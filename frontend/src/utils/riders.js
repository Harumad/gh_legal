/* Seed riders for a fresh workspace — shared by the Delivery riders page
   (as the collection's initial data) and the Orders assignment roster
   (as a read-only fallback so the rider dropdown is never empty). */
export function seedRiders() {
  return [
    { id: "rider-1", name: "Kofi Mensah", phone: "0244123456", regions: ["Accra", "East Legon", "Tema"], vehicle: "Motorbike", plate: "GR-1234-22", isActive: true },
    { id: "rider-2", name: "Fatima Alhassan", phone: "0201987654", regions: ["Kumasi"], vehicle: "Motorbike", plate: "AS-5521-23", isActive: true },
    { id: "rider-3", name: "Kwabena Owusu", phone: "0555112233", regions: [], vehicle: "Bicycle", plate: "", isActive: true },
  ];
}
