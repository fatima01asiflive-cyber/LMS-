import "dotenv/config";
import app from "./app";
import connectDB from "./utils/db";
import "./utils/redis";

const PORT = process.env.PORT || 8000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();