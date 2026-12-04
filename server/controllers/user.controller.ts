import ErrorHandler from "../utils/ErrorHandler";
import { Request, Response, NextFunction } from "express";
import userModel, { IUser } from "../models/user.model";
import { CatchAsyncError } from "../middleware/catchAsyncErrors";
import jwt from "jsonwebtoken";
import sendMail from "../utils/sendMail";

// register user
interface IRegistrationBody {
  email: string;
  name: string;
  password: string;
  avatar?: string;
}

interface IActivationToken {
  token: string;
  activationCode: string;
}

export const createActivationToken = (
  user: IUser | IRegistrationBody,
): IActivationToken => {
  const activationCode = Math.floor(1000 + Math.random() * 9000).toString();
  const secret = process.env.ACTIVATION_SECRET;

  if (!secret) {
    throw new Error("ACTIVATION_SECRET is not configured");
  }

  const token = jwt.sign({ email: user.email, activationCode }, secret, {
    expiresIn: "5m",
  });

  return { token, activationCode };
};

//activate user

export const registrationUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    const { name, email, password } = req.body as Partial<IRegistrationBody>;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      password.length < 6
    ) {
      return next(
        new ErrorHandler(
          "Name and email are required and password must be at least 6 characters",
          400,
        ),
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const isEmailExist = await userModel.findOne({ email: normalizedEmail });
    if (isEmailExist) {
      return next(new ErrorHandler("Email already exists", 400));
    }

    const userData: IRegistrationBody = {
      name: name.trim(),
      email: normalizedEmail,
      password,
    };

    const activationToken = createActivationToken(userData);
    const pendingUser = await userModel.create({
      name: userData.name,
      email: userData.email,
      password: userData.password,
    });

    try {
      await sendMail({
        email: userData.email,
        subject: "Activate your account",
        template: "activation-mail.ejs",
        data: {
          user: { name: userData.name },
          activationCode: activationToken.activationCode,
        },
      });
    } catch (error) {
      await pendingUser.deleteOne();
      throw error;
    }

    res.status(201).json({
      success: true,
      message: `Please check your email: ${userData.email} to activate your account`,
      activationToken: activationToken.token,
    });
  },
);

interface IActivationRequest {
  activation_token?: string;
  activationToken?: string;
  activation_code?: string;
  activationCode?: string;
}

export const activationUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    const body = req.body as IActivationRequest;
    const activationToken = body.activation_token ?? body.activationToken;
    const activationCode = body.activation_code ?? body.activationCode;

    if (!activationToken || !activationCode) {
      return next(
        new ErrorHandler(
          "Activation token and activation code are required",
          400,
        ),
      );
    }

    const secret = process.env.ACTIVATION_SECRET;
    if (!secret) {
      return next(new ErrorHandler("ACTIVATION_SECRET is not configured", 500));
    }

    let payload: { email: string; activationCode: string };
    try {
      payload = jwt.verify(activationToken, secret) as typeof payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        return next(
          new ErrorHandler(
            "Activation token has expired. Request a new activation code",
            400,
          ),
        );
      }
      return next(new ErrorHandler("Invalid activation token", 400));
    }

    if (payload.activationCode !== String(activationCode).trim()) {
      return next(new ErrorHandler("Invalid activation code", 400));
    }

    const user = await userModel.findOne({
      email: payload.email,
      isVerified: false,
    });
    if (!user) {
      return next(
        new ErrorHandler("No pending registration found for this token", 400),
      );
    }

    user.isVerified = true;
    await user.save();

    res.status(201).json({
      success: true,
      message: "Account activated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
    });
  },
);

export const resendActivationCode = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body as { email?: string };

    if (typeof email !== "string" || !email.trim()) {
      return next(new ErrorHandler("Email is required", 400));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await userModel.findOne({
      email: normalizedEmail,
      isVerified: false,
    });

    if (!user) {
      return next(
        new ErrorHandler("No pending registration found for this email", 400),
      );
    }

    const activationToken = createActivationToken({
      email: user.email,
      name: user.name,
      password: user.password,
    });

    await sendMail({
      email: user.email,
      subject: "Activate your account",
      template: "activation-mail.ejs",
      data: {
        user: { name: user.name },
        activationCode: activationToken.activationCode,
      },
    });

    res.status(200).json({
      success: true,
      message: "A new activation code has been sent",
      activationToken: activationToken.token,
    });
  },
);

//Login user
interface ILoginRequest {
  email: string;
  password: string;
}

const sendToken = (user: IUser, statusCode: number, res: Response): void => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const accessToken = jwt.sign({ id: user._id }, secret, { expiresIn: "5d" });
  const userData = user.toObject();
  delete userData.password;

  res.status(statusCode).json({
    success: true,
    accessToken,
    user: userData,
  });
};

export const loginUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as ILoginRequest;
      if (!email || !password) {
        return next(new ErrorHandler("Please provide email and password", 400));
      }

      const user = await userModel.findOne({ email }).select("+password");

      if (!user) {
        return next(new ErrorHandler("Invalid email or password", 400));
      }
      const isPasswordMatch = await user.comparePassword(password);
      if (!isPasswordMatch) {
        return next(new ErrorHandler("Invalid email or password", 400));
      }
      sendToken(user, 200, res);
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  },
);

//logout user
export const logoutUser = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.cookie("access_token", "", { maxAge: 1 });
      res.cookie("refresh_token", "", { maxAge: 1 });
      res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 400));
    }
  },
);
