import mongoose from "mongoose";
require("dotenv").config();

const dbUrl: string = process.env.DB_URL || "";

const connectDB = async () => {
  try {
    if (!dbUrl) {
      throw new Error("DB_URL is not configured");
    }
    await mongoose.connect(dbUrl);
    console.log(`Database connected: ${mongoose.connection.host}`);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown database error";
    console.error(`Database connection failed: ${message}`);
    setTimeout(connectDB, 5000);
  }
};

export default connectDB;
