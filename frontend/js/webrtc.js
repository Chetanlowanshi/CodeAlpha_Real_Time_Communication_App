class WebRTCManager {
    constructor(socket, localStream) {
        this.socket = socket;
        this.localStream = localStream;
        this.peers = new Map();
        this.pendingCandidates = new Map();

        this.configuration = {
            iceServers: [
                {
                    urls: "stun:stun.l.google.com:19302"
                }
            ]
        };

        this.initializeEvents();
    }

    initializeEvents() {
        this.socket.on("offer", async ({ sender, offer }) => {
            try {
                const peer = this.createPeer(sender);

                await peer.setRemoteDescription(offer);
                await this.flushCandidates(sender);

                const answer = await peer.createAnswer();

                await peer.setLocalDescription(answer);

                this.socket.emit("answer", {
                    target: sender,
                    answer: peer.localDescription
                });
            } catch (error) {
                console.error("Offer error:", error);
            }
        });

        this.socket.on("answer", async ({ sender, answer }) => {
            try {
                const peer = this.peers.get(sender);

                if (peer) {
                    await peer.setRemoteDescription(answer);
                    await this.flushCandidates(sender);
                }
            } catch (error) {
                console.error("Answer error:", error);
            }
        });

        this.socket.on("ice-candidate", async ({ sender, candidate }) => {
            if (!candidate) return;

            const peer = this.peers.get(sender);

            try {
                if (peer && peer.remoteDescription) {
                    await peer.addIceCandidate(candidate);
                } else {
                    if (!this.pendingCandidates.has(sender)) {
                        this.pendingCandidates.set(sender, []);
                    }

                    this.pendingCandidates.get(sender).push(candidate);
                }
            } catch (error) {
                console.error("ICE candidate error:", error);
            }
        });

        this.socket.on("user-left", ({ socketId }) => {
            this.removePeer(socketId);
        });
    }

    createPeer(socketId) {
        if (this.peers.has(socketId)) {
            return this.peers.get(socketId);
        }

        const peer = new RTCPeerConnection(this.configuration);

        this.peers.set(socketId, peer);

        this.localStream.getTracks().forEach((track) => {
            peer.addTrack(track, this.localStream);
        });

        peer.onicecandidate = (event) => {
            if (event.candidate) {
                this.socket.emit("ice-candidate", {
                    target: socketId,
                    candidate: event.candidate
                });
            }
        };

        peer.ontrack = (event) => {
            if (event.streams[0]) {
                this.addRemoteVideo(socketId, event.streams[0]);
            }
        };

        return peer;
    }

    async connectToPeer(socketId) {
        if (socketId === this.socket.id) return;
        if (this.peers.has(socketId)) return;

        try {
            const peer = this.createPeer(socketId);

            const offer = await peer.createOffer();

            await peer.setLocalDescription(offer);

            this.socket.emit("offer", {
                target: socketId,
                offer: peer.localDescription
            });
        } catch (error) {
            console.error("Connection error:", error);
            this.removePeer(socketId);
        }
    }

    async flushCandidates(socketId) {
        const peer = this.peers.get(socketId);
        const candidates = this.pendingCandidates.get(socketId) || [];

        for (const candidate of candidates) {
            try {
                await peer.addIceCandidate(candidate);
            } catch (error) {
                console.error("ICE candidate error:", error);
            }
        }

        this.pendingCandidates.delete(socketId);
    }

    addRemoteVideo(socketId, stream) {
        let card = document.getElementById(`video-${socketId}`);

        if (!card) {
            card = document.createElement("div");
            card.className = "video-card";
            card.id = `video-${socketId}`;

            const video = document.createElement("video");

            video.autoplay = true;
            video.playsInline = true;

            const name = document.createElement("span");

            name.className = "participant-name";
            name.textContent = "Participant";

            card.appendChild(video);
            card.appendChild(name);

            document.getElementById("videoGrid").appendChild(card);
        }

        card.querySelector("video").srcObject = stream;
    }

    async replaceVideoTrack(track) {
        for (const peer of this.peers.values()) {
            const sender = peer.getSenders().find(
                (sender) => sender.track?.kind === "video"
            );

            if (sender) {
                await sender.replaceTrack(track);
            }
        }
    }

    removePeer(socketId) {
        const peer = this.peers.get(socketId);

        if (peer) {
            peer.close();
            this.peers.delete(socketId);
        }

        this.pendingCandidates.delete(socketId);

        document.getElementById(`video-${socketId}`)?.remove();
    }

    closeAll() {
        for (const socketId of this.peers.keys()) {
            this.removePeer(socketId);
        }

        this.pendingCandidates.clear();
    }
}