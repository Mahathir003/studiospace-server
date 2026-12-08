import { client, studiosCollection } from "./db";

const sampleStudios = [
  {
    title: "Daylight Cyclorama Loft & Stage",
    category: "Photo Studios",
    hourlyRate: 85,
    securityDeposit: 150,
    maxCapacity: 15,
    location: "420 Mercer St, Suite 4B, SoHo, NY",
    imageUrl:
      "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1200&q=80",
    amenities: [
      "Cyclorama Wall",
      "3-Point LED Lighting Kit",
      "High-Speed Fiber Wi-Fi",
      "Makeup & Wardrobe Dressing Room",
      "Climate Control / AC",
    ],
    overview:
      "1,800 sq ft north-facing daylight photography loft featuring a 16ft pre-lit cyclorama wall, blackout curtains, and dedicated client styling suite.",
    ownerName: "Elena Vance",
    ownerEmail: "host@studiospace.demo",
    ownerPhoto: "",
    rating: 4.9,
    reviews: [],
    createdAt: new Date().toISOString(),
  },
  {
    title: "Neon Blackout Sound Stage A",
    category: "Sound Stages",
    hourlyRate: 140,
    securityDeposit: 300,
    maxCapacity: 25,
    location: "88 Greenpoint Ave, Brooklyn, NY",
    imageUrl:
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=1200&q=80",
    amenities: [
      "Soundproof Acoustic Panels",
      "Green Screen Backdrop",
      "Freight Elevator & Load-In Access",
      "3-Point LED Lighting Kit",
      "Climate Control / AC",
    ],
    overview:
      "Full acoustic-isolated cinema stage with 20ft overhead lighting grid, 200-amp camlock power distribution, and drive-in freight access.",
    ownerName: "Marcus Sterling",
    ownerEmail: "host@studiospace.demo",
    ownerPhoto: "",
    rating: 5.0,
    reviews: [],
    createdAt: new Date().toISOString(),
  },
  {
    title: "The Velvet Mic 4-Seat Podcast Suite",
    category: "Podcast Rooms",
    hourlyRate: 55,
    securityDeposit: 75,
    maxCapacity: 6,
    location: "1120 Sunset Blvd, Los Angeles, CA",
    imageUrl:
      "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=1200&q=80",
    amenities: [
      "Shure SM7B Podcast Mics",
      "Soundproof Acoustic Panels",
      "High-Speed Fiber Wi-Fi",
      "Client Lounge & Espresso Bar",
    ],
    overview:
      "Broadcast-ready video podcast studio equipped with four Shure SM7B microphones, Rodecaster Pro II, and customizable RGB ambient lighting.",
    ownerName: "Devon Brooks",
    ownerEmail: "host@studiospace.demo",
    ownerPhoto: "",
    rating: 4.8,
    reviews: [],
    createdAt: new Date().toISOString(),
  },
  {
    title: "Analog SSL Mixing & Vocal Suite",
    category: "Music Suites",
    hourlyRate: 95,
    securityDeposit: 200,
    maxCapacity: 8,
    location: "305 Music Row, Nashville, TN",
    imageUrl:
      "https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=1200&q=80",
    amenities: [
      "Soundproof Acoustic Panels",
      "High-Speed Fiber Wi-Fi",
      "Climate Control / AC",
      "Client Lounge & Espresso Bar",
    ],
    overview:
      "Treated live tracking room and isolation vocal booth tuned for vocalists, producers, and Dolby Atmos mixing sessions.",
    ownerName: "Clara Hayes",
    ownerEmail: "host@studiospace.demo",
    ownerPhoto: "",
    rating: 4.9,
    reviews: [],
    createdAt: new Date().toISOString(),
  },
  {
    title: "Sunlit Ceramics & Printmaking Atelier",
    category: "Art Workshops",
    hourlyRate: 45,
    securityDeposit: 100,
    maxCapacity: 14,
    location: "215 W Hubbard St, Chicago, IL",
    imageUrl:
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1200&q=80",
    amenities: [
      "High-Speed Fiber Wi-Fi",
      "Freight Elevator & Load-In Access",
      "Climate Control / AC",
      "Client Lounge & Espresso Bar",
    ],
    overview:
      "Industrial warehouse art workshop with utility slop sinks, heavy maple worktables, easels, and 14ft factory windows.",
    ownerName: "Sora Takahashi",
    ownerEmail: "host@studiospace.demo",
    ownerPhoto: "",
    rating: 4.7,
    reviews: [],
    createdAt: new Date().toISOString(),
  },
  {
    title: "Mid-Century Editorial Apartment Set",
    category: "Photo Studios",
    hourlyRate: 70,
    securityDeposit: 120,
    maxCapacity: 10,
    location: "742 Valencia St, San Francisco, CA",
    imageUrl:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80",
    amenities: [
      "3-Point LED Lighting Kit",
      "High-Speed Fiber Wi-Fi",
      "Makeup & Wardrobe Dressing Room",
      "Client Lounge & Espresso Bar",
    ],
    overview:
      "Curated lifestyle shoot set with warm walnut furniture, terrazzo kitchen island, and diffused afternoon golden-hour light.",
    ownerName: "Elena Vance",
    ownerEmail: "host@studiospace.demo",
    ownerPhoto: "",
    rating: 4.9,
    reviews: [],
    createdAt: new Date().toISOString(),
  },
];

async function seed() {
  await client.connect();
  const count = await studiosCollection.countDocuments();
  if (count === 0) {
    await studiosCollection.insertMany(sampleStudios);
    console.log("Seeded 6 sample studios successfully!");
  } else {
    console.log(`Database already contains ${count} studios. Skipping seed.`);
  }
  await client.close();
}

seed();
