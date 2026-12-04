import { RequestHandler, Router } from "express";
import {
  activationUser,
  loginUser,
  logoutUser,
  registrationUser,
  resendActivationCode,
} from "../controllers/user.controller";

const userRouter: Router = Router();

userRouter.post("/registration", registrationUser as unknown as RequestHandler);
userRouter.post("/activate-user", activationUser as unknown as RequestHandler);
userRouter.post(
  "/resend-activation",
  resendActivationCode as unknown as RequestHandler,
);
userRouter.post("/login", loginUser as unknown as RequestHandler);
userRouter.post("/login-user", loginUser as unknown as RequestHandler);

userRouter.get("/logout", logoutUser as unknown as RequestHandler);

export default userRouter;
