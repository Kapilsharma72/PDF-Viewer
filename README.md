 # PDF Review Dashboard 📄

A modern MERN stack application for PDF invoice processing with AI-powered data extraction using Gemini/Groq APIs.

## 🚀 Features

- **PDF Upload & Viewer**: Upload and view PDFs directly in the browser with zoom and navigation controls
- **AI Data Extraction**: Extract invoice data using Gemini or Groq AI models
- **CRUD Operations**: Complete invoice management (Create, Read, Update, Delete)
- **Search & Filter**: Search invoices by vendor name or invoice number
- **Modern UI**: Beautiful, responsive dashboard with glass morphism effects and animations
- **Real-time Updates**: Instant feedback with toast notifications

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, TailwindCSS, Framer Motion
- **Backend**: Node.js, Express.js, MongoDB Atlas
- **AI Integration**: Google Gemini API / Groq API
- **PDF Processing**: PDF.js for rendering, pdf-parse for extraction
- **Storage**: MongoDB GridFS for PDF storage
- **Deployment**: Vercel (Frontend), Render/Railway (Backend)

## 📂 Project Structure

```
pdf-dashboard/
├── backend/
│   ├── src/
│   │   ├── controllers/      # Request handlers
│   │   ├── models/           # MongoDB schemas
│   │   ├── routes/           # API routes
│   │   ├── services/         # Business logic
│   │   ├── middleware/       # Custom middleware
│   │   ├── utils/            # Helper functions
│   │   └── server.js         # Entry point
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable components
│   │   ├── pages/            # Page components
│   │   ├── hooks/            # Custom hooks
│   │   ├── services/         # API services
│   │   ├── types/            # TypeScript types
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env
│   └── package.json
│
└── README.md
```

## 🔧 Installation & Setup

### Prerequisites

- Node.js v18+ and npm/yarn
- MongoDB Atlas account
- Gemini API key or Groq API key

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/pdf-dashboard
GEMINI_API_KEY=your_gemini_api_key_here
GROQ_API_KEY=your_groq_api_key_here
```

4. Start the server:
```bash
npm run dev  # Development mode
npm start    # Production mode
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
VITE_API_URL=http://localhost:5000
```

4. Start the development server:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
```

## 📡 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Endpoints

#### 1. Upload PDF
```http
POST /upload
Content-Type: multipart/form-data

Body: FormData with 'pdf' field
```

**Response:**
```json
{
  "success": true,
  "fileId": "abc123",
  "fileName": "invoice.pdf",
  "fileSize": 1024000
}
```

#### 2. Extract Data with AI
```http
POST /extract
Content-Type: application/json

{
  "fileId": "abc123",
  "model": "gemini" // or "groq"
}
```

**Response:**
```json
{
  "success": true,
  "fileId": "abc123",
  "model": "gemini",
  "extractedData": {
    "vendor": {
      "name": "ACME Corp",
      "address": "123 Main St",
      "taxId": "12-3456789"
    },
    "invoice": {
      "number": "INV-001",
      "date": "2024-01-15",
      "currency": "USD",
      "subtotal": 1000,
      "taxPercent": 10,
      "total": 1100,
      "lineItems": [...]
    }
  }
}
```

#### 3. Save Invoice
```http
POST /invoices
Content-Type: application/json

{
  "fileId": "abc123",
  "fileName": "invoice.pdf",
  "vendor": {...},
  "invoice": {...}
}
```

#### 4. Get Invoices
```http
GET /invoices?q=searchterm&page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "invoices": [...],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 48,
    "itemsPerPage": 10
  }
}
```

#### 5. Get Invoice by ID
```http
GET /invoices/:id
```

#### 6. Update Invoice
```http
PUT /invoices/:id
Content-Type: application/json

{
  "vendor": {...},
  "invoice": {...}
}
```

#### 7. Delete Invoice
```http
DELETE /invoices/:id
```

## 🚀 Deployment

### Frontend Deployment (Vercel)

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy:
```bash
cd frontend
vercel
```

3. Update environment variables in Vercel dashboard:
   - `VITE_API_URL`: Your backend URL

### Backend Deployment (Render)

1. Create a new Web Service on Render
2. Connect your GitHub repository
3. Configure:
   - Build Command: `npm install`
   - Start Command: `npm start`
4. Add environment variables:
   - `MONGODB_URI`
   - `GEMINI_API_KEY` or `GROQ_API_KEY`

### Backend Deployment (Railway)

1. Install Railway CLI:
```bash
npm i -g @railway/cli
```

2. Deploy:
```bash
cd backend
railway login
railway init
railway up
```

3. Add environment variables in Railway dashboard

## 🔐 Environment Variables

### Backend (.env)
```env
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/pdf-dashboard
GEMINI_API_KEY=your_gemini_api_key_here
GROQ_API_KEY=your_groq_api_key_here
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000  # Development
VITE_API_URL=https://your-api.render.com  # Production
```

## 📝 MongoDB Schema

```javascript
{
  fileId: String,
  fileName: String,
  vendor: {
    name: String,
    address: String,
    taxId: String
  },
  invoice: {
    number: String,
    date: String,
    currency: String,
    subtotal: Number,
    taxPercent: Number,
    total: Number,
    poNumber: String,
    poDate: String,
    lineItems: [{
      description: String,
      unitPrice: Number,
      quantity: Number,
      total: Number
    }]
  },
  extractedBy: {
    model: String,
    timestamp: Date
  },
  createdAt: Date,
  updatedAt: Date
}
```

## ✅ Acceptance Criteria

- ✅ PDF uploads and displays in viewer
- ✅ Extraction works with Gemini/Groq and returns structured JSON
- ✅ Edited fields persist in MongoDB
- ✅ CRUD operations work (list, search, update, delete)
- ✅ Proper folder structure with readable function names
- ✅ Both backend & frontend deployed
- ✅ Clean, modern UI with animations

## 🎥 Demo

[Watch Demo Video](https://your-demo-link.com) (3-5 minutes)

## 📸 Screenshots

![Dashboard](https://your-screenshot-link.com/dashboard.png)
![Invoice List](https://your-screenshot-link.com/list.png)
![AI Extraction](https://your-screenshot-link.com/extract.png)

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Author

Your Name - [GitHub](https://github.com/yourusername)

## 🙏 Acknowledgments

- Google Gemini API for AI extraction
- Groq for fast inference
- MongoDB Atlas for database hosting
- Vercel & Render for deployment platforms