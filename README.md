# FOW Technologies and Solutions: website + MongoDB backend

## Run it
1. Install Node.js 18+ and MongoDB (or create a free MongoDB Atlas cluster).
2. In this folder: `npm install`
3. Copy `.env.example` to `.env`, then set MONGODB_URI, ADMIN_USER, ADMIN_PASSWORD, JWT_SECRET.
4. `npm start`
5. Website: http://localhost:3000   Admin: http://localhost:3000/admin.html

## How it works
- Customers fill the Contact form. It saves to the `inquiries` collection in MongoDB:
  name, phone, email, company, city, purpose (website, app, game, etc.), budget, message.
- Only the admin can read it. The admin page needs your ADMIN_USER and ADMIN_PASSWORD.
- Admin can search, change status (new, contacted, in-progress, closed) and delete.

## Team photos
Put photos in `public/team/` and add `photo:'team/name.jpg'` to that person in the TEAM list in `public/index.html`.

## Going live
Deploy on Render, Railway or a VPS, use MongoDB Atlas, serve over HTTPS, and use a strong admin password.
