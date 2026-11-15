require("dotenv").config();

import type { NextFunction, Request, Response } from "express";
 export const express = require("express");
import  cors = require("cors");
import  cookieParser = require("cookie-parser");
import { ErrorMiddleware } from "./middleware/error" ;
import userRouter from "./routes/user.route";
const app = express();

//body parser
app.use(express.json({ limit: "50mb" }));

//cookie parser
app.use(cookieParser());

// cors=> cross origin resource sharing
app.use(
  cors({
    origin: process.env.ORIGIN,
  }),
);

//routes
app.use("/api/v1", userRouter);


//testing api
app.get("/test", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "API is working ",
  });
});

// unknown route
app.all(/.*/, (req: Request, res: Response, next: NextFunction) => {
  const err: Error & { statusCode?: number } = new Error(
    `Route ${req.originalUrl} not found`,
  );
  err.statusCode = 404;
  next(err);
});

app.use(ErrorMiddleware);

module.exports = app;
