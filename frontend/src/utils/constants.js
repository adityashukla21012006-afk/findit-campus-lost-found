export const ITEM_CATEGORIES = [
  "Electronics",
  "Bags & Accessories",
  "Bottles & Containers",
  "Keys & ID Cards",
  "Books & Stationery",
  "Other",
];

export const CAMPUS_LOCATIONS = [
  "Central Library",
  "Engineering Block",
  "Student Cafeteria",
  "Sports Complex",
  "Main Auditorium",
  "Campus Grounds",
];

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function extractErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0 && detail[0]?.msg) {
    return detail[0].msg;
  }
  return error?.message || "Something went wrong. Please try again.";
}

export function formatStatLabel(key) {
  return key.replaceAll("_", " ");
}
