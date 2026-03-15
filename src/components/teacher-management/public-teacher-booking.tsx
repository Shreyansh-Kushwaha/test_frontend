"use client";

import React, { useState, useMemo, useEffect } from "react";
import Lottie from "lottie-react";
import bookingAnim from "@/assets/lottie/booking.json";
import successAnim from "@/assets/lottie/success.json";

type Slot = {
  date: string;
  time: string;
};

type Country = {
  code: string;
  dialCode: string;
  name: string;
  maxLength: number;
};

const COUNTRIES: Country[] = [
  { code: "IN", dialCode: "+91", name: "India", maxLength: 10 },
  { code: "US", dialCode: "+1", name: "USA", maxLength: 10 },
  { code: "CA", dialCode: "+1", name: "Canada", maxLength: 10 },
  { code: "GB", dialCode: "+44", name: "UK", maxLength: 10 },
  { code: "AU", dialCode: "+61", name: "Australia", maxLength: 9 },
];

export default function PublicTeacherBooking() {
  const [date, setDate] = useState("");
  const [selectedSlots, setSelectedSlots] = useState<Slot[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<Country>(COUNTRIES[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  /* ---------- AUTO-DETECT COUNTRY ---------- */
  useEffect(() => {
    const region = navigator.language.split("-")[1];
    const detected = COUNTRIES.find((c) => c.code === region);
    if (detected) setCountry(detected);
  }, []);

  /* ---------- SLOTS ---------- */
  const slots = (() => {
    const arr: string[] = [];
    let mins = 9 * 60;
    while (mins + 40 <= 21 * 60) {
      arr.push(
        `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(
          mins % 60
        ).padStart(2, "0")}`
      );
      mins += 40;
    }
    return arr;
  })();

  const toggleSlot = (time: string) => {
    if (!date) return alert("Select date first");
    const exists = selectedSlots.find(
      (s) => s.date === date && s.time === time
    );
    if (exists) {
      setSelectedSlots(selectedSlots.filter((s) => s !== exists));
    } else {
      if (selectedSlots.length >= 3) return alert("Max 3 slots allowed");
      setSelectedSlots([...selectedSlots, { date, time }]);
    }
  };

  const isSelected = (time: string) =>
    selectedSlots.some((s) => s.date === date && s.time === time);

  /* ---------- PHONE FORMAT ---------- */
  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, country.maxLength);
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  };

  /* ---------- VALIDATION ---------- */
  const validate = () => {
    const e: Record<string, string> = {};

    if (!name.trim()) e.name = "Full name is required";
    if (!email.trim()) e.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Invalid email address";

    if (phone.replace(/\D/g, "").length !== country.maxLength)
      e.phone = `Enter a valid ${country.maxLength}-digit phone number`;

    if (!date) e.date = "Date is required";
    if (selectedSlots.length === 0) e.slots = "Select at least one slot";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const isFormValid = useMemo(
    () =>
      name &&
      email &&
      phone.replace(/\D/g, "").length === country.maxLength &&
      date &&
      selectedSlots.length > 0,
    [name, email, phone, date, selectedSlots, country]
  );

  /* ---------- SUBMIT ---------- */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setLoading(true);

      const payload = {
        name,
        email,
        // UPDATE: Sending ONLY digits (e.g., "9876543210"), no country code
        phone: phone.replace(/\D/g, ""),
        date,
        slots: selectedSlots.map((s) =>
          new Date(`${s.date}T${s.time}:00`).toISOString()
        ),
      };

      await fetch(
        "https://n8n.supersheldon.com/webhook/availibilty-timing-round1",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      setSubmitted(true);
    } catch {
      alert("Submission failed");
    } finally {
      setLoading(false);
    }
  };

  /* ---------- SUCCESS ---------- */
  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <Lottie animationData={successAnim} loop={false} className="w-64" />
        <h2 className="text-2xl font-bold mt-4">Submitted Successfully</h2>
      </div>
    );
  }

  /* ---------- FORM ---------- */
  return (
    <div className="min-h-screen flex justify-center items-center bg-gray-50 p-6">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-xl space-y-4">
        <Lottie animationData={bookingAnim} loop className="w-48 mx-auto" />

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Date */}
          <div>
            <label>
              Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              className="w-full border px-3 py-2 rounded"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            {errors.date && <p className="text-red-500">{errors.date}</p>}
          </div>

          {/* Slots */}
          <div>
            <label>
              Select Time Slots <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleSlot(slot)}
                  className={`border px-2 py-1 rounded ${
                    isSelected(slot) ? "bg-black text-white" : ""
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
            {errors.slots && <p className="text-red-500">{errors.slots}</p>}
          </div>

          {/* Full Name */}
          <div>
            <label>
              Full Name <span className="text-red-500">*</span>{" "}
              <span className="text-gray-500">
                (Enter the same name you submitted in the form)
              </span>
            </label>
            <input
              className="w-full border px-3 py-2 rounded"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && <p className="text-red-500">{errors.name}</p>}
          </div>

          {/* Email */}
          <div>
            <label>
              Email Address <span className="text-red-500">*</span>{" "}
              <span className="text-gray-500">
                (Enter the same email you submitted in the form)
              </span>
            </label>
            <input
              className="w-full border px-3 py-2 rounded"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && <p className="text-red-500">{errors.email}</p>}
          </div>

          {/* Phone */}
          <div>
            <label>
              Phone Number <span className="text-red-500">*</span>{" "}
              <span className="text-gray-500">
                (Enter the same phone number you submitted in the form)
              </span>
            </label>

            <div className="flex gap-2">
              <select
                value={country.code}
                onChange={(e) =>
                  setCountry(
                    COUNTRIES.find((c) => c.code === e.target.value)!
                  )
                }
                className="border px-2 rounded"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.dialCode})
                  </option>
                ))}
              </select>

              <input
                className="flex-1 border px-3 py-2 rounded"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
              />
            </div>

            {errors.phone && <p className="text-red-500">{errors.phone}</p>}
          </div>

          {/* Preview */}
          {isFormValid && (
            <div className="bg-gray-100 p-3 rounded text-sm">
              <p>👤 {name}</p>
              <p>📧 {email}</p>
              <p>
                📞 {country.dialCode}
                {phone.replace(/\D/g, "")}
              </p>
            </div>
          )}

          <button
            disabled={!isFormValid || loading}
            className="w-full bg-black text-white py-2 rounded disabled:opacity-50"
          >
            Submit Availability
          </button>
        </form>
      </div>
    </div>
  );
}