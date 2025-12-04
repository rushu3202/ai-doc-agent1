# AI Document Agent

## Overview

The AI Document Agent is a productivity-focused web application that enables users to upload documents (PDF, DOCX, XLSX, PPTX, TXT, and images) and perform AI-powered operations on them. The application provides document summarization, text rewriting with different tones, key point extraction, report generation, question answering, document comparison, template-based report generation, and batch processing capabilities. Built with a modern React frontend and Express backend, it leverages OpenAI's GPT-5 model through Replit's AI Integrations service for natural language processing tasks. Users must authenticate via Replit Auth (OAuth) to access the application.

## Recent Changes

- **User Authentication**: Integrated Replit Auth for secure login/logout via OAuth (Google, GitHub, X, Apple, email)
- **PostgreSQL Database**: Migrated from in-memory storage to PostgreSQL with Drizzle ORM for persistent data
- **User-Scoped Documents**: All documents are now linked to users - each user only sees their own documents
- **Operation Limits**: Free users limited to 20 AI operations per month; subscription tiers prepared (Basic £9/mo, Pro £29/mo, Business £79/mo)
- **Landing Page**: New public landing page with features overview and pricing for unauthenticated users
- **Protected Routes**: All document API endpoints require authentication
- **Multiple File Formats**: Added support for Excel (.xlsx), PowerPoint (.pptx), and images (with OCR) in addition to PDF, Word, and text files
- **Batch Processing**: Users can upload and process up to 10 documents at once
- **Document Comparison**: Compare two documents side-by-side with AI analysis (full, summary, or key differences)
- **Template Library**: 12 predefined templates across 5 categories (HR, Business, Technical, Legal, Academic) for structured report generation
- **Export Functionality**: Export AI results as PDF, Word (.docx), or Markdown files

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, built using Vite as the build tool and development server.

**UI Component Library**: Shadcn/ui (New York style) - A collection of accessible, customizable Radix UI components styled with Tailwind CSS. Components follow a design system inspired by Linear and Notion, prioritizing clarity and professional polish.

**State Management**: 
- React hooks for local component state
- TanStack Query (React Query) for server state management and caching
- No global state management library - state is lifted to parent components when needed

**Routing**: Wouter - A lightweight client-side routing library

**Styling**: 
- Tailwind CSS with custom design tokens
- CSS variables for theme customization
- Support for light/dark themes via ThemeProvider context
- Custom spacing primitives (2, 4, 6, 8, 12, 16)

**Key Design Decisions**:
- Component composition over inheritance
- Progressive disclosure of complexity
- Responsive feedback for all user actions
- Mobile-first responsive design with sidebar collapsing on smaller screens

### Backend Architecture

**Runtime**: Node.js with TypeScript, using ESM modules

**Framework**: Express.js for HTTP server and routing

**API Design**: RESTful API pattern with the following key endpoints:
- `POST /api/documents/upload` - Document upload with file validation
- `GET /api/documents/:id` - Retrieve specific document
- `GET /api/documents` - List all documents
- `POST /api/process` - Execute AI operations on documents
- `DELETE /api/documents/:id` - Remove documents

**File Processing**:
- Multer for multipart form data handling with 10MB file size limit
- PDF parsing via `pdf-parse` library
- DOCX parsing via `mammoth` library
- XLSX parsing via `xlsx` (SheetJS) library
- PPTX parsing via `officeparser` library
- Image OCR via `tesseract.js` library
- Plain text file support
- In-memory file storage during processing

**AI Integration**:
- OpenAI SDK configured to use Replit's AI Integrations service
- Uses GPT-5 model (latest as of August 2025)
- Five distinct AI operations with customizable parameters:
  - Summarization (short/medium/long)
  - Rewriting (professional/simple/formal/casual tones)
  - Key point extraction
  - Report generation
  - Question answering

**Error Handling**:
- File type validation (PDF, DOCX, XLSX, PPTX, TXT, and images)
- File size limits
- Structured error responses
- Request logging with timestamps

### Data Storage

**Current Implementation**: PostgreSQL with Drizzle ORM
- DatabaseStorage class in `server/storage.ts`
- All data persisted to PostgreSQL database
- User-scoped queries ensure data isolation

**Database Schema** (defined in `shared/schema.ts`):
- `users` table: User authentication and subscription data
- `sessions` table: Session management for Replit Auth
- `documents` table: User documents with content and metadata
- `process_results` table: AI operation results linked to documents

**Data Models**:
- `User`: id (Replit ID), email, firstName, lastName, profileImageUrl, subscriptionTier, operationsUsed, operationsLimit, stripeCustomerId, stripeSubscriptionId
- `Document`: id, userId, filename, fileType, fileSize, content, uploadedAt
- `ProcessResult`: id, documentId, userId, action, result, createdAt
- Zod schemas for runtime validation and insert types via `drizzle-zod`

**Rationale**: PostgreSQL provides persistent, scalable storage with ACID compliance. User-scoped queries ensure data isolation, and the schema supports future subscription/billing features.

### Build and Deployment

**Development Mode**:
- Vite dev server with HMR (Hot Module Replacement)
- Vite middleware integrated with Express
- Source maps enabled for debugging

**Production Build**:
- Client: Vite builds optimized React bundle to `dist/public`
- Server: esbuild bundles server code to single `dist/index.cjs` file
- Selected dependencies bundled to reduce cold start syscalls
- External dependencies kept separate for package manager optimization

**Environment Variables**:
- `DATABASE_URL` - PostgreSQL connection string (when database provisioned)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - Replit AI service endpoint
- `AI_INTEGRATIONS_OPENAI_API_KEY` - Replit AI service authentication
- `SESSION_SECRET` - Secret key for session encryption (required for Replit Auth)
- `NODE_ENV` - Development/production mode

## External Dependencies

### AI Services

**Replit AI Integrations**: Provides OpenAI-compatible API access without requiring separate API keys. Configured via environment variables for base URL and authentication. Currently using GPT-5 model for all natural language processing tasks.

### UI Framework

**Radix UI Primitives**: Comprehensive collection of unstyled, accessible UI components including dialogs, dropdowns, tooltips, popovers, and more. Provides WAI-ARIA compliant foundations for custom-styled components.

**Shadcn/ui**: Pre-configured component library built on Radix UI and Tailwind CSS, following the "New York" design style. Components are copied into the project for full customization.

### File Processing Libraries

**pdf-parse**: Pure JavaScript PDF text extraction without external dependencies

**mammoth**: Converts DOCX files to HTML/text, preserving document structure

**multer**: Express middleware for handling multipart/form-data file uploads

### Development Tools

**TypeScript**: Static type checking across client and server code

**Vite**: Fast development server with HMR and optimized production builds

**Tailwind CSS**: Utility-first CSS framework with custom design tokens

**PostCSS**: CSS processing with autoprefixer plugin

**ESBuild**: Fast JavaScript/TypeScript bundler for server code

### Database

**PostgreSQL**: Relational database for persistent storage (via Neon)

**Drizzle ORM**: Type-safe ORM with migration support, configured for PostgreSQL dialect

**pg**: PostgreSQL client library for Node.js

**connect-pg-simple**: PostgreSQL session store for Replit Auth sessions

### Supporting Libraries

**TanStack Query**: Server state management, caching, and synchronization

**React Hook Form**: Form state management with Zod validation

**Zod**: Schema validation for runtime type safety

**date-fns**: Date formatting and manipulation

**nanoid**: Unique ID generation

**react-dropzone**: Drag-and-drop file upload interface

**wouter**: Lightweight client-side routing