import express from "express";
import dotenv from "dotenv";
// import connectDB from "./config/db"; // or wherever your db connection is

dotenv.config();

// 1. Initialize Express app FIRST
const app = express();

app.use(express.json());

// Example routes...

const PORT = process.env.PORT || 8000;

// 2. Start the server without DB connection
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
