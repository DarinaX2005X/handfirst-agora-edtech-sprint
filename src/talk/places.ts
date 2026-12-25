import type { PlaceId, Text } from "@/shared/types";

// Where the three places are, in the words a caller needs. The signs in the scene show
// the same names, so that a player can look around and read the answer.

/** One piece of an address. */
export type PlaceSlot =
  | "city"
  | "district"
  | "street"
  | "crossing" // the second street of a corner
  | "number"
  | "landmark"
  | "station"
  | "line"
  | "platform"
  | "exit"
  | "road"
  | "km"
  | "direction"
  | "coordinates";

export type Sign = {
  id: string;
  /** What is written on the sign. */
  text: Text;
  gives: PlaceSlot;
};

export type PlaceCard = {
  id: PlaceId;
  /** Signs that have to be readable in the scene. */
  signs: readonly Sign[];
  /** What the phone shows on its emergency screen, for a caller who cannot find a sign. */
  phoneShows: Text | null;
  /** Any one of these sets is enough to send an ambulance to the right spot. */
  enough: readonly (readonly PlaceSlot[])[];
  /** The slots a dispatcher asks for, most useful first. */
  wants: readonly PlaceSlot[];
  /** The whole address as a good caller says it. */
  best: Text;
};

export const PLACES: Readonly<Record<PlaceId, PlaceCard>> = {
  saigon: {
    id: "saigon",
    signs: [
      { id: "street", text: { en: "Hoa Mai", vi: "Hoa Mai" }, gives: "street" },
      { id: "crossing", text: { en: "Hoa Lan", vi: "Hoa Lan" }, gives: "crossing" },
      { id: "number", text: { en: "18", vi: "18" }, gives: "number" },
      { id: "pharmacy", text: { en: "Pharmacy", vi: "Nhà thuốc" }, gives: "landmark" },
      { id: "coffee", text: { en: "Coffee", vi: "Cà phê" }, gives: "landmark" },
    ],
    phoneShows: null,
    enough: [
      ["street", "crossing"],
      ["street", "number"],
      ["street", "landmark"],
    ],
    wants: ["street", "number", "crossing", "landmark"],
    best: {
      en: "18 Hoa Mai Street, on the corner of Hoa Lan, the coffee shop opposite the pharmacy",
      vi: "số 18 đường Hoa Mai, ngay góc Hoa Lan, quán cà phê đối diện nhà thuốc",
    },
  },
  metro: {
    id: "metro",
    signs: [
      { id: "station", text: { en: "Museum", vi: "Bảo Tàng" }, gives: "station" },
      { id: "line", text: { en: "Line 2", vi: "Tuyến 2" }, gives: "line" },
      { id: "platform", text: { en: "To Harbour", vi: "Hướng Bến Cảng" }, gives: "platform" },
      { id: "exit", text: { en: "Exit B", vi: "Lối ra B" }, gives: "exit" },
    ],
    phoneShows: null,
    enough: [
      ["station", "platform"],
      ["station", "line"],
    ],
    wants: ["station", "line", "platform", "exit"],
    best: {
      en: "Museum station, line 2, on the platform towards Harbour",
      vi: "ga Bảo Tàng, tuyến số 2, trên sân ga hướng đi Bến Cảng",
    },
  },
  road: {
    id: "road",
    signs: [
      { id: "road", text: { en: "27", vi: "QL 27" }, gives: "road" },
      { id: "km", text: { en: "km 62", vi: "Km 62" }, gives: "km" },
      { id: "bridge", text: { en: "Stone Bridge 300 m", vi: "Cầu Đá 300 m" }, gives: "landmark" },
    ],
    phoneShows: {
      en: "Your location: 11.8420, 108.6135",
      vi: "Vị trí của bạn: 11.8420, 108.6135",
    },
    enough: [["road", "km"], ["km", "direction"], ["coordinates"]],
    wants: ["road", "km", "direction", "landmark", "coordinates"],
    best: {
      en: "Road 27, kilometre 62, going down from the pass, just before the stone bridge",
      vi: "quốc lộ 27, cây số 62, chiều xuống đèo, ngay trước cầu Đá",
    },
  },
};
