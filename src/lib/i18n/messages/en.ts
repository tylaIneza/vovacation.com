// Canonical English source. Every other language file in this directory
// must satisfy this exact shape (TS enforces it) — if a language is missing
// a key, it fails to compile, so gaps can't silently ship as English text
// mislabeled as translated.
const messages = {
  nav: {
    stays: "Stays",
    destinations: "Destinations",
    deals: "Deals",
    experiences: "Experiences",
    about: "About",
    listProperty: "List your property",
  },
  header: {
    signIn: "Sign in",
    register: "Register",
    signOut: "Sign out",
  },
  hero: {
    headline: "Discover places you’ll love. Stay your way.",
    subtext:
      "Explore unique hotels, resorts, apartments, and homes around the world and book your next unforgettable stay with confidence.",
    searchButton: "Search",
    destinationRequiredToast: "Tell us where you're headed first",
  },
  auth: {
    login: {
      title: "Welcome back",
      subtitle: "Sign in to manage your bookings.",
      emailLabel: "Email",
      passwordLabel: "Password",
      forgotPassword: "Forgot password?",
      signIn: "Sign in",
      signingIn: "Signing in…",
      noAccount: "New to VOVACATION?",
      createAccount: "Create an account",
      incorrectCredentialsToast: "Incorrect email or password",
    },
  },
  footer: {
    tagline: "Your journey starts here. Premium stays, honest prices, worldwide.",
    madeFor: "Made for travelers, everywhere.",
    companyHeading: "Company",
    supportHeading: "Support",
    partnersHeading: "Partners",
    legalHeading: "Legal",
    aboutLink: "About VOVACATION",
    careersLink: "Careers",
    pressLink: "Press",
    helpCenterLink: "Help center",
    safetyLink: "Safety information",
    cancellationLink: "Cancellation options",
    contactLink: "Contact us",
    listPropertyLink: "List your property",
    partnerHelpLink: "Partner help",
    privacyLink: "Privacy",
    termsLink: "Terms",
  },
  home: {
    popularDestinations: {
      title: "Popular destinations",
      subtitle: "Trending places to stay around the world.",
    },
    featuredStays: {
      title: "Featured stays",
      subtitle: "Hand-picked hotels, resorts, and homes our guests love.",
    },
    journeyHighlights: {
      title: "Your journey starts with the right stay",
      subtitle:
        "From the first moment you start planning to the moment you arrive, Vovacation helps you discover places that make every journey feel special.",
      card1Title: "Discover More",
      card1Desc: "Explore beautiful destinations, hidden gems, and places worth adding to your journey.",
      card2Title: "Stay Your Way",
      card2Desc: "From hotels and resorts to apartments and homes, find a stay that fits the way you travel.",
      card3Title: "Every Journey Is Different",
      card3Desc:
        "Whether you're planning a relaxing escape, a family adventure, or your next big trip, find a place made for your journey.",
      card4Title: "Make Every Stay Count",
      card4Desc:
        "Choose places that give you more than a room — create memories that stay with you long after the journey ends.",
    },
    trustHighlights: {
      title: "Why choose VOVACATION",
      subtitle: "Every stay is backed by our promise to make travel simple, safe, and worth it.",
      item1Title: "Best price guarantee",
      item1Desc: "Find it cheaper elsewhere and we'll match the price.",
      item2Title: "Secure payments",
      item2Desc: "Your payment details are encrypted and never stored by us.",
      item3Title: "Verified properties",
      item3Desc: "Every property is reviewed by our team before it goes live.",
      item4Title: "24/7 support",
      item4Desc: "Real humans, ready to help before, during, and after your trip.",
    },
    specialOffers: {
      title: "Special offers",
      subtitle: "Limited-time savings on stays worldwide.",
      offer1Title: "Weekend deals",
      offer1Desc: "Short escapes with up to 20% off Friday–Sunday stays.",
      offer2Title: "Luxury offers",
      offer2Desc: "Save on 5-star resorts and suites, hand-picked by our team.",
      offer3Title: "Last-minute deals",
      offer3Desc: "Book within the next 48 hours and save on select stays.",
      exploreLabel: "Explore",
    },
    newsletter: {
      title: "Get deals before anyone else",
      subtitle: "Subscribe for exclusive offers and travel inspiration, straight to your inbox.",
      placeholder: "you@example.com",
      subscribe: "Subscribe",
      subscribing: "Subscribing…",
      successToast: "You're subscribed — welcome to VOVACATION.",
    },
  },
};

export type Messages = typeof messages;
export default messages;
