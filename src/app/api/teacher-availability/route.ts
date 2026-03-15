import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/config/apiUrl";

// ----------------------------------------------------------------------
// 1. Helper: Get Auth Headers (for your backend API)
// ----------------------------------------------------------------------
async function getAuthHeaders(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader) {
    return {
      "Content-Type": "application/json",
      "Authorization": authHeader,
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value || cookieStore.get("token")?.value;

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ----------------------------------------------------------------------
// 2. GET Handler (Fetches Data from Backend)
// ----------------------------------------------------------------------
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    const headers = await getAuthHeaders(req);
    let targetUrl = "";

    if (type === "teachers") {
      targetUrl = `${API_URL}/users?role=teacher`;
    } else {
      const params = new URLSearchParams(searchParams);
      params.delete("type");
      targetUrl = `${API_URL}/availability/?${params.toString()}`;
    }

    const res = await fetch(targetUrl, {
      method: "GET",
      headers,
      credentials: "include",
      cache: "no-store",
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });

  } catch (error) {
    console.error("Teacher Availability Proxy GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// ----------------------------------------------------------------------
// 3. POST Handler (HANDLES BOTH AIRTABLE & BACKEND)
// ----------------------------------------------------------------------
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log("Incoming POST Payload:", body);

    // 🕵️‍♂️ CHECK: Is this a Public Form submission?
    const isAirtableSubmission =
      Array.isArray(body.slots) &&
      body.name &&
      body.email &&
      body.phone;

    // ==========================================
    // OPTION A: Public Form -> Send to Airtable
    // ==========================================
    if (isAirtableSubmission) {
      console.log("👉 Routing to Airtable...");
      const { name, email, phone, slots } = body;

      // ✅ FIXED:
      // 1. Added SPACE before "-1" to match your screenshot ("Teacher availability -1")
      // 2. Removed the "Date" field completely as requested
      const airtablePayload = {
        fields: {
          "Teacher Name": name,
          "Teacher Email": email,
          "Teacher PhoneNumber": phone,
          "Teacher availability -1": slots[0] || null,
          "Teacher availability -2": slots[1] || null,
          "Teacher availability -3": slots[2] || null,
        },
      };

      const res = await fetch(
        `https://api.airtable.com/v0/${process.env.AIRTABLE_BASE_ID}/${process.env.AIRTABLE_TABLE_NAME}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(airtablePayload),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        console.error("❌ Airtable error:", JSON.stringify(data));
        return NextResponse.json({ success: false, error: data }, { status: 500 });
      }

      return NextResponse.json({ success: true, data }, { status: 200 });
    }

    // ==========================================
    // OPTION B: Internal Request -> Proxy to Backend API
    // ==========================================
    else {
      console.log("👉 Routing to Backend API...");
      const headers = await getAuthHeaders(req);

      const res = await fetch(`${API_URL}/availability/`, {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify(body),
      });

      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

  } catch (error) {
    console.error("Teacher Availability POST Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
