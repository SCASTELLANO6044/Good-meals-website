"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { appendPlateInquiry } from "@/lib/contact-message";

type PlateInquiryContextValue = {
  message: string;
  setMessage: Dispatch<SetStateAction<string>>;
  addPlate: (summary: string) => boolean;
};

const PlateInquiryContext = createContext<PlateInquiryContextValue | null>(null);

export function PlateInquiryProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");

  function addPlate(summary: string) {
    const result = appendPlateInquiry(message, summary);
    if (result.status === "full") return false;
    setMessage(result.message);
    return true;
  }

  return <PlateInquiryContext.Provider value={{ message, setMessage, addPlate }}>{children}</PlateInquiryContext.Provider>;
}

export function usePlateInquiry() {
  const value = useContext(PlateInquiryContext);
  if (!value) throw new Error("Plate inquiry controls require PlateInquiryProvider.");
  return value;
}
