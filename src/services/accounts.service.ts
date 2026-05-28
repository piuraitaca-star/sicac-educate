import supabase from "@/integrations/supabase/client";
import { CreateAccountData, CreateAccountResponse } from "@/models/dto/users/create-user.dto";

export async function createUserAccount(data: CreateAccountData): Promise<CreateAccountResponse> {
  try {
    const { data: response, error } = await supabase.functions.invoke<CreateAccountResponse>(
      "create-account",
      {
        body: data,
      }
    );

    // Handle Supabase function error - try to extract message from response
    if (error) {
      console.error("Error calling create-account function:", error);
      
      // Check if there's a response with an error message (for 400 responses)
      if (response && !response.success && response.error) {
        throw new Error(response.error);
      }
      
      // Try to parse error message that contains JSON (e.g., "Edge function returned 400: Error, {...}")
      const errorMessage = error.message || "";
      const jsonMatch = errorMessage.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsedError = JSON.parse(jsonMatch[0]);
          if (parsedError.error) {
            throw new Error(parsedError.error);
          }
        } catch {
          // Ignore JSON parse errors
        }
      }
      
      throw new Error(error.message || "Error al crear la cuenta");
    }

    // Handle unsuccessful response
    if (!response?.success) {
      throw new Error(response?.error || "Error desconocido al crear la cuenta");
    }

    return response;
  } catch (error: any) {
    console.error("Error in createUserAccount:", error);
    throw error;
  }
}

export async function createTeacherAccount(data: Omit<CreateAccountData, "role" | "año_ciclo" | "cursos">): Promise<CreateAccountResponse> {
  return createUserAccount({ ...data, role: "profesor" });
}

export async function createStudentAccount(data: Omit<CreateAccountData, "role">): Promise<CreateAccountResponse> {
  return createUserAccount({ ...data, role: "estudiante" });
}
