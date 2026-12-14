import { connectDB } from '../config/db.js'
import { User } from '../models/userModel.js'
import { Doctor } from '../models/doctorModel.js'

export async function seedInitialUsers() {
  await connectDB()

  const defaultAdmin = {
    name: 'Admin User',
    email: 'admin@medicare.local',
    password: 'AdminPassword123!',
    role: 'admin',
  }

  const defaultPatient = {
    name: 'Alex Patient',
    email: 'patient@medicare.local',
    password: 'PatientPassword123!',
    role: 'patient',
  }

  const seedDoctors = [
    {
      name: 'Dr. Sarah Smith',
      email: 'doctor@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Cardiology',
        qualifications: ['MBBS', 'MD - Cardiology', 'FACC'],
        experience: 12,
        consultationFee: 150,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '09:00', end: '16:00' },
        },
        bio: 'Senior consultant cardiologist specializing in preventive cardiovascular disease, echocardiography, and heart failure management.',
        isActive: true,
      },
    },
    {
      name: 'Dr. James Wilson',
      email: 'jwilson@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Neurology',
        qualifications: ['MBBS', 'DM - Neurology'],
        experience: 15,
        consultationFee: 180,
        availability: {
          days: ['Tuesday', 'Wednesday', 'Thursday'],
          workingHours: { start: '10:00', end: '17:00' },
        },
        bio: 'Consultant Neurologist with extensive research in neuro-degenerative disorders, epilepsy, and stroke rehabilitation.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Emily Chen',
      email: 'echen@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Pediatrics',
        qualifications: ['MBBS', 'MD - Pediatrics', 'DCH'],
        experience: 8,
        consultationFee: 100,
        availability: {
          days: ['Monday', 'Wednesday', 'Friday', 'Saturday'],
          workingHours: { start: '08:30', end: '15:30' },
        },
        bio: 'Compassionate pediatrician focusing on pediatric immunizations, developmental milestones, and neonatal acute care.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Marcus Vance',
      email: 'mvance@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Orthopedics',
        qualifications: ['MBBS', 'MS - Orthopedics'],
        experience: 10,
        consultationFee: 140,
        availability: {
          days: ['Monday', 'Tuesday', 'Thursday'],
          workingHours: { start: '09:30', end: '16:30' },
        },
        bio: 'Orthopedic surgeon focusing on sports injuries, arthroscopic joint reconstruction, and spinal ergonomics.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Ralph Edwards',
      email: 'redwards@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Dermatologist',
        qualifications: ['MBBS', 'MD - Dermatology', 'FAAD'],
        experience: 10,
        consultationFee: 20,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          workingHours: { start: '08:00', end: '18:00' },
        },
        bio: 'Over 10 years in clinical dermatology with a focus on a wide range of conditions from acne to autoimmune skin disorders. Specializes in General Dermatology, Skin Allergy Treatment, and Acne & Scarring Care.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Ronald Richards',
      email: 'rrichards@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Neurologist',
        qualifications: ['MBBS', 'DM - Neurology'],
        experience: 12,
        consultationFee: 20,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '08:00', end: '17:00' },
        },
        bio: 'Experienced clinical neurologist specializing in chronic migraine management, neuropathy, and cognitive health.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Albert Boje',
      email: 'aboje@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Dentist',
        qualifications: ['BDS', 'MDS - Orthodontics'],
        experience: 9,
        consultationFee: 20,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          workingHours: { start: '08:30', end: '17:30' },
        },
        bio: 'Specialist dental surgeon committed to painless dentistry, aesthetic restorations, and preventive oral healthcare.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Floyd Miles',
      email: 'fmiles@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Neurologist',
        qualifications: ['MBBS', 'MD', 'DM - Neurology'],
        experience: 14,
        consultationFee: 20,
        availability: {
          days: ['Monday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '09:00', end: '17:00' },
        },
        bio: 'Consultant in neurophysiology, movement disorders, sleep medicine, and comprehensive nerve diagnostics.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Leslie Alexander',
      email: 'lalexander@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Psychiatrist',
        qualifications: ['MBBS', 'MD - Psychiatry'],
        experience: 11,
        consultationFee: 20,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '08:00', end: '16:00' },
        },
        bio: 'Board-certified psychiatrist offering compassionate psychotherapy, stress and anxiety support, and mental wellness strategies.',
        isActive: true,
      },
    },
    {
      name: 'Prof. Brooklyn Crean',
      email: 'bcrean@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'General Practitioner',
        qualifications: ['MBBS', 'MRCGP', 'PhD - Family Medicine'],
        experience: 18,
        consultationFee: 30,
        availability: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '08:00', end: '18:00' },
        },
        bio: 'Senior academic and primary healthcare clinician dedicated to holistic family medicine, lifestyle wellness, and chronic illness care.',
        isActive: true,
      },
    },
    {
      name: 'Dr. Courtney Henry',
      email: 'chenry@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Cardiologist',
        qualifications: ['MBBS', 'MD - Cardiology'],
        experience: 13,
        consultationFee: 20,
        availability: {
          days: ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          workingHours: { start: '09:00', end: '17:00' },
        },
        bio: 'Leading cardiologist with focus on coronary artery health, hypertension management, and preventive cardiac screenings.',
        isActive: true,
      },
    },
    {
      name: 'Prof. Eleanor Pena',
      email: 'epena@medicare.local',
      password: 'DoctorPassword123!',
      role: 'doctor',
      profile: {
        specialization: 'Psychiatrist',
        qualifications: ['MBBS', 'MD', 'FAPA'],
        experience: 16,
        consultationFee: 32,
        availability: {
          days: ['Monday', 'Wednesday', 'Friday'],
          workingHours: { start: '08:30', end: '16:30' },
        },
        bio: 'Distinguished professor of behavioral health providing evidence-based neuropsychiatric treatments and mindfulness consultations.',
        isActive: true,
      },
    },
  ]

  // Seed Admin & Patient
  for (const basicUser of [defaultAdmin, defaultPatient]) {
    let user = await User.findOne({ email: basicUser.email })
    if (!user) {
      user = await User.create(basicUser)
      console.log(`[Seed] Created initial user: ${user.email} (${user.role})`)
    }
  }

  // Seed Doctors & Linked Profiles
  for (const docData of seedDoctors) {
    let docUser = await User.findOne({ email: docData.email })
    if (!docUser) {
      docUser = await User.create({
        name: docData.name,
        email: docData.email,
        password: docData.password,
        role: docData.role,
      })
      console.log(`[Seed] Created doctor user: ${docUser.email}`)
    }

    const docProfile = await Doctor.findOne({ user: docUser._id })
    if (!docProfile) {
      await Doctor.create({
        user: docUser._id,
        ...docData.profile,
      })
      console.log(`[Seed] Created doctor profile for: ${docData.name} (${docData.profile.specialization})`)
    }
  }

  console.log('[Seed] Seeding complete with MongoDB documents.')
}

// If executed directly from CLI: node server/utils/seedUsers.js
if (process.argv[1]?.includes('seedUsers.js')) {
  seedInitialUsers()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]', err)
      process.exit(1)
    })
}
