import { RequestHandler, Router } from "express";
import { registrationUser } from "../controllers/user.controller";

const userRouter = Router();

userRouter.post("/registration", registrationUser as unknown as RequestHandler);

export default userRouter;
