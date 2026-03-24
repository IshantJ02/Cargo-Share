require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Container = require('./models/Container');
const Booking = require('./models/Booking');

const ROUTES = [
  {
    source: { name: 'Mumbai, India', coordinates: { type: 'Point', coordinates: [72.8777, 19.0760] } },
    destination: { name: 'Dubai, UAE', coordinates: { type: 'Point', coordinates: [55.2708, 25.2048] } }
  },
  {
    source: { name: 'Chennai, India', coordinates: { type: 'Point', coordinates: [80.2707, 13.0827] } },
    destination: { name: 'Singapore', coordinates: { type: 'Point', coordinates: [103.8198, 1.3521] } }
  },
  {
    source: { name: 'Delhi, India', coordinates: { type: 'Point', coordinates: [77.1025, 28.7041] } },
    destination: { name: 'London, UK', coordinates: { type: 'Point', coordinates: [-0.1276, 51.5074] } }
  },
  {
    source: { name: 'Kolkata, India', coordinates: { type: 'Point', coordinates: [88.3639, 22.5726] } },
    destination: { name: 'Shanghai, China', coordinates: { type: 'Point', coordinates: [121.4737, 31.2304] } }
  },
  {
    source: { name: 'Bangalore, India', coordinates: { type: 'Point', coordinates: [77.5946, 12.9716] } },
    destination: { name: 'New York, USA', coordinates: { type: 'Point', coordinates: [-74.0060, 40.7128] } }
  },
  {
    source: { name: 'Ahmedabad, India', coordinates: { type: 'Point', coordinates: [72.5714, 23.0225] } },
    destination: { name: 'Hamburg, Germany', coordinates: { type: 'Point', coordinates: [9.9937, 53.5511] } }
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Container.deleteMany({});
    await Booking.deleteMany({});
    console.log('Cleared existing data');

    // Create admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@cargoshare.com',
      password: 'admin123',
      role: 'admin',
      status: 'active',
      emailVerified: true
    });

    // Create traders
    const trader1 = await User.create({
      name: 'Rajesh Kumar',
      email: 'trader1@cargoshare.com',
      password: 'trader123',
      role: 'trader',
      status: 'active',
      phone: '+91 98765 43210',
      emailVerified: true
    });

    const trader2 = await User.create({
      name: 'Priya Sharma',
      email: 'trader2@cargoshare.com',
      password: 'trader123',
      role: 'trader',
      status: 'active',
      phone: '+91 87654 32109',
      emailVerified: true
    });

    // Create LSPs
    const lsp1 = await User.create({
      name: 'Ocean Freight Solutions',
      email: 'lsp1@cargoshare.com',
      password: 'lsp123',
      role: 'lsp',
      status: 'active',
      phone: '+91 76543 21098',
      emailVerified: true,
      verified: true,
      verificationBadge: 'gold',
      rating: 4.7,
      totalRatings: 156,
      companyDetails: {
        companyName: 'Ocean Freight Solutions Pvt. Ltd.',
        registrationNumber: 'OFS2024001',
        address: 'Dock Road, Mumbai 400001',
        website: 'https://oceanfreight.example.com',
        description: 'Leading ocean freight provider with 15+ years experience.'
      },
      transportModes: ['ship', 'road'],
      fleetDetails: {
        totalVehicles: 25,
        totalContainers: 180,
        operatingRegions: ['South Asia', 'Middle East', 'Southeast Asia']
      }
    });
    // Fix status (pre-save sets LSP to pending)
    lsp1.status = 'active';
    await lsp1.save();

    const lsp2 = await User.create({
      name: 'Global Air Cargo',
      email: 'lsp2@cargoshare.com',
      password: 'lsp123',
      role: 'lsp',
      status: 'active',
      phone: '+91 65432 10987',
      emailVerified: true,
      verified: true,
      verificationBadge: 'silver',
      rating: 4.3,
      totalRatings: 89,
      companyDetails: {
        companyName: 'Global Air Cargo Ltd.',
        registrationNumber: 'GAC2024002',
        address: 'Airport Road, Delhi 110037',
        website: 'https://globalair.example.com',
        description: 'Premium air freight services worldwide.'
      },
      transportModes: ['air', 'road'],
      fleetDetails: {
        totalVehicles: 12,
        totalContainers: 60,
        operatingRegions: ['Asia', 'Europe', 'North America']
      }
    });
    lsp2.status = 'active';
    await lsp2.save();

    console.log('Created users');

    // Create containers
    const containerData = [
      { provider: lsp1._id, route: ROUTES[0], departureTime: daysFromNow(3), containerType: '40ft', transportMode: 'ship', totalCapacity: 100, basePrice: 2500, description: 'Standard 40ft container — Mumbai to Dubai via sea route. Weekly departures.' },
      { provider: lsp1._id, route: ROUTES[1], departureTime: daysFromNow(5), containerType: '20ft', transportMode: 'ship', totalCapacity: 50, basePrice: 1800, description: 'Compact 20ft container for Southeast Asia route.' },
      { provider: lsp1._id, route: ROUTES[3], departureTime: daysFromNow(7), containerType: '40ft-hc', transportMode: 'ship', totalCapacity: 100, basePrice: 3200, description: 'High-cube container for oversized cargo. Shanghai route.' },
      { provider: lsp2._id, route: ROUTES[2], departureTime: daysFromNow(2), containerType: 'reefer', transportMode: 'air', totalCapacity: 40, basePrice: 8500, description: 'Temperature-controlled air freight to London.' },
      { provider: lsp2._id, route: ROUTES[4], departureTime: daysFromNow(4), containerType: '40ft', transportMode: 'air', totalCapacity: 80, basePrice: 12000, description: 'Express air cargo to New York. 48-hour delivery.' },
      { provider: lsp2._id, route: ROUTES[5], departureTime: daysFromNow(6), containerType: 'flat-rack', transportMode: 'ship', totalCapacity: 60, basePrice: 4500, description: 'Flat-rack for heavy machinery. Hamburg route.' }
    ];

    const containers = [];
    for (const data of containerData) {
      data.availableSpace = data.totalCapacity;
      data.pricePerUnit = data.basePrice;
      data.grid = {
        rows: 10,
        cols: 10,
        cells: Array(10).fill(null).map(() => Array(10).fill('available'))
      };
      // Mark unavailable cells for capacity < 100
      if (data.totalCapacity < 100) {
        let count = 0;
        for (let r = 9; r >= 0; r--) {
          for (let c = 9; c >= 0; c--) {
            if (count >= (100 - data.totalCapacity)) break;
            data.grid.cells[r][c] = 'unavailable';
            count++;
          }
          if (count >= (100 - data.totalCapacity)) break;
        }
      }
      const container = await Container.create(data);
      containers.push(container);
    }

    console.log('Created 6 containers');

    // Create sample bookings
    const booking1 = await Booking.create({
      trader: trader1._id,
      container: containers[0]._id,
      bookedSpace: 15,
      gridCells: generateGridCells(0, 15),
      shipmentDetails: {
        description: 'Textile goods — cotton fabric rolls',
        weight: 2000,
        hsCode: '5208',
        pickupAddress: 'Surat, Gujarat',
        deliveryAddress: 'Dubai Textile Souk'
      },
      amount: 15 * 2500,
      pricePerUnit: 2500,
      paymentStatus: 'completed',
      status: 'confirmed'
    });

    // Update container grid for booking1
    const c0 = containers[0];
    const cells1 = generateGridCells(0, 15);
    for (const cell of cells1) {
      c0.grid.cells[cell.row][cell.col] = 'booked';
    }
    c0.markModified('grid.cells');
    c0.availableSpace -= 15;
    c0.bookings.push(booking1._id);
    await c0.save();

    const booking2 = await Booking.create({
      trader: trader2._id,
      container: containers[0]._id,
      bookedSpace: 10,
      gridCells: generateGridCells(15, 10),
      shipmentDetails: {
        description: 'Spices — turmeric and cardamom',
        weight: 1500,
        hsCode: '0910',
        pickupAddress: 'Kochi, Kerala',
        deliveryAddress: 'Dubai Spice Market'
      },
      amount: 10 * 2500,
      pricePerUnit: 2500,
      paymentStatus: 'completed',
      status: 'confirmed'
    });

    const cells2 = generateGridCells(15, 10);
    for (const cell of cells2) {
      c0.grid.cells[cell.row][cell.col] = 'booked';
    }
    c0.markModified('grid.cells');
    c0.availableSpace -= 10;
    c0.bookings.push(booking2._id);
    await c0.save();

    const booking3 = await Booking.create({
      trader: trader1._id,
      container: containers[4]._id,
      bookedSpace: 20,
      gridCells: generateGridCells(0, 20),
      shipmentDetails: {
        description: 'Electronics — mobile phone accessories',
        weight: 800,
        hsCode: '8517',
        pickupAddress: 'Noida, UP',
        deliveryAddress: 'New York, NY'
      },
      amount: 20 * 12000,
      pricePerUnit: 12000,
      paymentStatus: 'completed',
      status: 'confirmed'
    });

    const c4 = containers[4];
    const cells3 = generateGridCells(0, 20);
    for (const cell of cells3) {
      c4.grid.cells[cell.row][cell.col] = 'booked';
    }
    c4.markModified('grid.cells');
    c4.availableSpace -= 20;
    c4.bookings.push(booking3._id);
    await c4.save();

    console.log('Created 3 sample bookings');

    console.log('\n═══════════════════════════════════════════');
    console.log('  ✅ SEED COMPLETE');
    console.log('═══════════════════════════════════════════');
    console.log('\n  Test Accounts:');
    console.log('  ─────────────');
    console.log('  Admin:   admin@cargoshare.com / admin123');
    console.log('  Trader:  trader1@cargoshare.com / trader123');
    console.log('  Trader:  trader2@cargoshare.com / trader123');
    console.log('  LSP:     lsp1@cargoshare.com / lsp123');
    console.log('  LSP:     lsp2@cargoshare.com / lsp123');
    console.log('═══════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function generateGridCells(startIndex, count) {
  const cells = [];
  for (let i = startIndex; i < startIndex + count; i++) {
    cells.push({ row: Math.floor(i / 10), col: i % 10 });
  }
  return cells;
}

seed();
