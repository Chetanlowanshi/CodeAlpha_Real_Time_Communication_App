# ConnectMeet - Real-Time Communication App

ConnectMeet is a real-time video conferencing and collaboration application developed as Task 4 of the CodeAlpha internship.

## Features

- User registration and login
- JWT-based authentication
- Create and join meetings using unique meeting codes
- Multi-user video and audio calling
- Microphone and camera controls
- Real-time screen sharing
- File sharing up to 5 MB
- Collaborative whiteboard
- Encrypted communication using HTTPS and WebRTC

## Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript
- WebRTC
- Socket.io Client

### Backend
- Node.js
- Express.js
- Socket.io
- MongoDB Atlas
- Mongoose
- JWT
- bcryptjs
- Helmet

## Installation and Setup

1. Clone the repository.
2. Open the project in VS Code.
3. Navigate to the backend folder:

   ```bash
   cd backend
   npm install
   ```

4. Create a `.env` file using `.env.example` as a reference.

   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   SSL_PASSPHRASE=your_certificate_password
   ```

5. Generate a local SSL certificate using Windows PowerShell from the backend directory:

   ```powershell
   New-Item -ItemType Directory -Path certs -Force
   $cert = New-SelfSignedCertificate -DnsName "localhost" -CertStoreLocation "Cert:\CurrentUser\My"
   $password = Read-Host "Enter certificate password" -AsSecureString
   Export-PfxCertificate -Cert $cert -FilePath ".\certs\localhost.pfx" -Password $password
   Export-Certificate -Cert $cert -FilePath ".\certs\localhost.cer"
   Import-Certificate -FilePath ".\certs\localhost.cer" -CertStoreLocation "Cert:\CurrentUser\Root"
   ```

   Set SSL_PASSPHRASE in `.env` to the certificate password.

6. Start the server:

   ```bash
   npm run dev
   ```

7. Open the application:

   https://localhost:5000/login.html

## Security

- Password hashing using bcryptjs
- JWT-based authentication
- HTTPS/TLS transport encryption
- WebRTC media encryption
- Protected API routes
- Authenticated Socket.io connections
- API rate limiting
- Sensitive credentials excluded from version control

## Limitations

- Self-signed certificates are intended for local development.
- WebRTC connections across restrictive networks may require a TURN server.
- File sharing is limited to 5 MB.

## Developer

Chetan Lowanshi

## Internship

CodeAlpha - Full Stack Development

Task 4: Real-Time Communication App
