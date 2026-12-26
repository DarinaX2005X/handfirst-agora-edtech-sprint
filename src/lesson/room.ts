"use client";

import { createContext, useContext } from "react";
import type { LessonScene } from "@/stage/scenes/room";

/** The scene of the lesson, once it has been built. */
export const Room = createContext<LessonScene | null>(null);
export const useRoom = () => useContext(Room);
