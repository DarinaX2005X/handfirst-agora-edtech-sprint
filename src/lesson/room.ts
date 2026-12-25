"use client";

import { createContext, useContext } from "react";
import type { LessonRoom } from "@/stage/scenes/lesson";

/** The scene of the lesson, once it has been built. */
export const Room = createContext<LessonRoom | null>(null);
export const useRoom = () => useContext(Room);
