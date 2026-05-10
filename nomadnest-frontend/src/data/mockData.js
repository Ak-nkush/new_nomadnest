export const MOCK_USER = {
  _id: '64f1a2b3c4d5e6f7a8b9c0d1',
  fullName: 'Niharika Singh',
  email: 'niharika@vit.ac.in',
  university: 'Vellore Institute of Technology',
  course: 'B.Tech Computer Science',
  yearOfStudy: '2nd',
  bio: 'CS student at VIT. Love solo travel, photography and trying local food wherever I go.',
  profilePhoto: null,
  linkedInUrl: 'https://linkedin.com/in/niharika-singh',
  verificationLevel: 'emailVerified',
  trustScore: 74,
  trustBadge: 'trustedTraveller',
}

export const MOCK_REQUESTS = {
  incoming: [
    {
      _id: 'r1',
      from: { fullName: 'Amit Verma', university: 'DTU Delhi', course: 'B.Tech ECE', verificationLevel: 'fullyVerified', trustScore: 85, destination: 'Delhi', purpose: 'homeVisit', compatibilityScore: 81 },
      sentAt: '2025-04-14T10:30:00Z',
    },
    {
      _id: 'r2',
      from: { fullName: 'Megha Joshi', university: 'Symbiosis Pune', course: 'BBA', verificationLevel: 'emailVerified', trustScore: 58, destination: 'Mumbai', purpose: 'internship', compatibilityScore: 67 },
      sentAt: '2025-04-13T08:00:00Z',
    },
  ],
  outgoing: [
    {
      _id: 'r3',
      to: { fullName: 'Arjun Mahadole', university: 'BITS Pilani', verificationLevel: 'fullyVerified', trustScore: 88, destination: 'Mumbai', compatibilityScore: 94 },
      sentAt: '2025-04-12T14:00:00Z',
      status: 'pending',
    },
  ],
}

export const MOCK_CONVERSATIONS = [
  { _id: 'c1', type: 'direct', participant: { fullName: 'Sneha Rao', university: 'IIT Bombay', verificationLevel: 'fullyVerified' }, lastMessage: 'Are you taking the 8am train?', lastMessageTime: '2025-04-14T14:22:00Z', unread: 2 },
  { _id: 'c2', type: 'group', groupName: 'Mumbai Internship Crew', participants: 4, lastMessage: 'Anyone near Andheri?', lastMessageTime: '2025-04-13T18:10:00Z', unread: 0 },
]

export const MOCK_MESSAGES = {
  c1: [
    { _id: 'msg1', senderId: 'u3', text: 'Hey! So excited we matched', time: '2025-04-14T13:00:00Z', read: true },
    { _id: 'msg2', senderId: 'me', text: 'Same! Which date are you heading to Mumbai?', time: '2025-04-14T13:05:00Z', read: true },
    { _id: 'msg3', senderId: 'u3', text: 'June 1st. You?', time: '2025-04-14T13:07:00Z', read: true },
    { _id: 'msg4', senderId: 'me', text: 'Same day! Are you taking the 8am train?', time: '2025-04-14T14:20:00Z', read: false },
    { _id: 'msg5', senderId: 'u3', text: 'Are you taking the 8am train?', time: '2025-04-14T14:22:00Z', read: true },
  ],
  c2: [
    { _id: 'msg6', senderId: 'u2', text: 'Hey everyone, confirmed BKC office address', time: '2025-04-13T17:00:00Z', read: true },
    { _id: 'msg7', senderId: 'me', text: "Perfect, I'll save it. What time should we meet?", time: '2025-04-13T17:10:00Z', read: true },
    { _id: 'msg8', senderId: 'u4', text: 'Anyone near Andheri?', time: '2025-04-13T18:10:00Z', read: false },
  ],
}

export const BADGE_CONFIG = {
  newMember:          { label: 'New Member',         color: 'bg-sand-200 text-sand-700',        dot: 'bg-sand-400' },
  buildingTrust:      { label: 'Building Trust',     color: 'bg-yellow-100 text-yellow-700',    dot: 'bg-yellow-400' },
  trustedTraveller:   { label: 'Trusted Traveller',  color: 'bg-emerald-100 text-emerald-700',  dot: 'bg-emerald-500' },
  verifiedCompanion:  { label: 'Verified Companion', color: 'bg-amber-100 text-amber-700',      dot: 'bg-amber-500' },
}

export const VERIFICATION_CONFIG = {
  unverified:     { label: 'Unverified',      color: 'text-red-500',     bg: 'bg-red-50 border-red-200' },
  emailVerified:  { label: 'Email Verified',  color: 'text-yellow-600',  bg: 'bg-yellow-50 border-yellow-200' },
  idVerified:     { label: 'ID Verified',     color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  fullyVerified:  { label: 'Fully Verified',  color: 'text-amber-600',   bg: 'bg-amber-50 border-amber-200' },
}

export const PURPOSE_LABELS = {
  internship: 'Internship',
  fieldVisit: 'Field Visit',
  fellowship: 'Fellowship',
  volunteer: 'Volunteer',
  homeVisit: 'Home Visit',
  summerBreak: 'Summer Break',
  winterBreak: 'Winter Break',
  studyExchange: 'Study Exchange',
  gapYear: 'Gap Year',
  casual: 'Casual',
  casualTrip: 'Casual Trip',
}