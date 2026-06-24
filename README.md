# BFHL Graph Hierarchy Builder

A full-stack REST API project for the Chitkara Full Stack Engineering Challenge.

## Tech Stack
- **Backend**: Node.js + Express
- **Frontend**: React + Vite

## Project Structure
```
├── backend/          # Express REST API
│   ├── server.js
│   ├── routes/
│   ├── controllers/
│   └── utils/
└── frontend/         # React + Vite UI
    └── src/
```

## Running Locally

### Backend (port 5000)
```bash
cd backend
npm install
npm start
```

### Frontend (port 3000)
```bash
cd frontend
npm install
npm run dev
```

## API

```
POST /bfhl
Content-Type: application/json

{ "data": ["A->B", "A->C", "B->D"] }
```

## Deployment
- **Backend**: Render
- **Frontend**: Vercel
