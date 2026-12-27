import { comparePassword } from "@/lib/auth/hash";
import { signToken } from "@/lib/auth/jwt";
import { prisma } from "@/lib/prisma/prisma";

export async function loginUser(data: { email: string; password: string }) {
  try {
    const email = data.email.trim().toLowerCase();
    // 1. Find the user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // 2. If user doesn't exist, throw error
    if (!user) {
      throw new Error("Invalid email or password");
    }

    // 3. Check if user has a password (might be OAuth user)
    if (!user.password) {
      if (user.authProvider === "GOOGLE") {
        throw new Error(
          "This account uses Google Sign-In. Please continue with Google."
        );
      }
      throw new Error("Invalid email or password");
    }

    // 4. Compare the provided password with the hashed password in DB
    const isValid = await comparePassword(data.password, user.password);

    if (!isValid) {
      throw new Error("Invalid email or password");
    }

    // 5. Generate JWT Token
    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    // 6. Return safe user data and token
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerified: user.emailVerified,
        role: user.role,
      },
      token,
    };
  } catch (error: any) {
    console.error("Login Service Error:", error);
    throw error;
  }
}
