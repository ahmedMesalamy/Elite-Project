// The English dictionary. This is the *reference* shape — `ar.ts` is typed
// against it, so adding a key here forces you to add its Arabic counterpart.

export const en = {
  meta: {
    title: 'Elite Store',
    description: 'Modern wardrobe essentials, thoughtfully made to last.',
    notFound: 'Not found',
  },
  common: {
    brand: 'Elite',
    continueShopping: 'Continue shopping',
    noImage: 'No image',
    loading: 'Loading…',
  },
  // Deliberately says nothing about delivery or discounts. Both of those are
  // now real, configurable offers with banners of their own (see `offers`
  // below), and a hard-coded "over $75" here would go on contradicting them the
  // moment somebody moved the threshold.
  announcement: 'New season essentials · Easy 30-day returns',
  nav: {
    shop: 'Shop',
    account: 'Account',
    signIn: 'Sign in',
    bag: 'Bag',
    // The bar shows the bag as an icon with the count as a badge, and the badge
    // is `aria-hidden` — so this is how the count reaches a screen reader.
    bagCount: (count: number) => `Bag (${count} ${count === 1 ? 'item' : 'items'})`,
    language: 'Language',
    // The switcher shows one chip naming where a click leads, so the label has
    // to say so too — "AR" alone gives a screen reader nothing to go on.
    switchTo: (language: string) => `Switch to ${language}`,
    // Language names as this language calls them, so the sentence above reads
    // as English throughout rather than switching script mid-phrase.
    languages: { en: 'English', ar: 'Arabic' },
    // The phone header collapses the links behind one button. The label names
    // the action rather than the destination, because the same button closes.
    menu: 'Menu',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
  },
  theme: {
    // One button cycling through all three, so the label names the action
    // rather than the destination.
    label: 'Change theme',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    // Read out by screen readers after each press — the icon alone says nothing.
    announce: (mode: string) => `Theme: ${mode}`,
  },
  wishlist: {
    nav: 'Saved',
    // Same reason as `nav.bagCount`: the header badge is `aria-hidden`, so the
    // count has to travel in the accessible name.
    navCount: (count: number) => `Saved (${count} ${count === 1 ? 'item' : 'items'})`,
    heading: 'Saved items',
    meta: 'Saved items — Elite Store',
    emptyHeading: 'Nothing saved yet',
    emptyBody: 'Tap the heart on any product to keep it here for later.',
    add: 'Save for later',
    remove: 'Remove from saved',
    loading: 'Loading your saved items…',
  },
  home: {
    eyebrow: 'New Season',
    heading: 'Wardrobe essentials, made to last.',
    subheading:
      'Considered basics in premium fabrics — designed to be worn, washed, and worn again.',
    allProducts: 'All products',
    resultsFor: (query: string) => `Results for “${query}”`,
    itemCount: (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`,
    emptySearch: 'No products match your search.',
    emptyFilters: 'No products match these filters.',
  },
  search: {
    placeholder: 'Search products…',
    label: 'Search products',
    submit: 'Search',
  },
  sort: {
    label: 'Sort',
    newest: 'Newest',
    priceAsc: 'Price: low to high',
    priceDesc: 'Price: high to low',
  },
  pagination: {
    label: 'Pagination',
    previous: 'Previous',
    next: 'Next',
    position: (page: number, total: number) => `Page ${page} of ${total}`,
  },
  filters: {
    heading: 'Filter',
    clear: 'Clear',
    category: 'Category',
    size: 'Size',
    color: 'Color',
    // Announced on the phone-width toggle, which is collapsed by default — the
    // count is the only way to know filters are on without opening the panel.
    activeCount: (count: number) => `${count} filter${count === 1 ? '' : 's'} applied`,
  },
  product: {
    home: 'Home',
    size: 'Size',
    color: 'Color',
    // A discounted price is two numbers side by side. Sighted shoppers read the
    // strike-through; these labels are what carries that same "was / now" to a
    // screen reader, which would otherwise announce two bare amounts.
    priceWas: 'Was',
    priceNow: 'Now',
    /** The saving, rounded to whole percent, as shown on the card badge. */
    savePercent: (percent: number) => `Save ${percent}%`,
    colorCount: (count: number) => `${count} ${count === 1 ? 'color' : 'colors'}`,
    noVariants: 'This product has no options available yet.',
    soldOutCombo: 'That size and color combination is sold out.',
    lowStock: (count: number) => `Only ${count} left in this option.`,
    selectOptions: 'Select size & color',
    addToBag: 'Add to bag',
    soldOut: 'Sold out',
    addedToBag: 'Added to bag',
    viewBag: 'View bag',
    // Joined onto the live free-delivery wording under the add-to-bag button,
    // rather than repeating a delivery promise this file cannot keep current.
    returnsNote: '30-day returns',
    related: 'You may also like',
  },
  // The two configurable offers. Every string here is a *fallback*: an editor
  // can overwrite the banner wording in Site Settings → Offers, and these are
  // what the storefront writes for them until they do — from the live numbers,
  // so the sentence cannot outlive the figure it quotes.
  offers: {
    freeItemBanner: (buy: number, free: number, total: number) =>
      free === 1
        ? `Buy ${buy}, get one free — the cheapest of every ${total} is on us.`
        : `Buy ${buy}, get ${free} free — the ${free} cheapest of every ${total} are on us.`,
    freeDeliveryBanner: (amount: string) => `Free delivery on every order over ${amount}.`,
    /** Names the discount in the bag summary, opposite the amount it took off. */
    freeItemLabel: (buy: number, free: number) => `Buy ${buy}, get ${free} free`,
    freeItemEarned: (count: number) =>
      `${count} ${count === 1 ? 'item is' : 'items are'} free in this bag.`,
    freeItemProgress: (count: number) =>
      `Add ${count} more ${count === 1 ? 'item' : 'items'} and the cheapest one is free.`,
    /** Closes the corner popup. The icon is an X and says nothing on its own. */
    dismiss: 'Dismiss',
  },
  // Curated groups of products — "Best sellers", "Summer sale" — created under
  // Shop → Collections and shown on the home page.
  collections: {
    /** Names the row of photo cards for a screen reader. */
    sectionLabel: 'Shop our collections',
    /** The affordance on each photo card. The card itself is the link. */
    shopCta: 'Shop the collection',
    viewAll: 'View all',
    empty: 'Nothing has been added to this collection yet.',
    // The carousel style's controls. The row itself is announced by the
    // collection's own name, so these only have to say what the buttons do.
    previous: 'Previous products',
    next: 'More products',
    pause: 'Stop the carousel',
    play: 'Start the carousel',
  },
  cart: {
    loadingBag: 'Loading your bag…',
    emptyHeading: 'Your bag is empty',
    emptyBody: 'Nothing here yet — let’s fix that.',
    heading: 'Your bag',
    decrease: 'Decrease quantity',
    increase: 'Increase quantity',
    remove: 'Remove',
    summary: 'Order summary',
    subtotal: 'Subtotal',
    shipping: 'Shipping',
    shippingAtCheckout: 'Calculated at checkout',
    free: 'Free',
    freeShippingProgress: (amount: string) => `Add ${amount} more for free delivery.`,
    freeShippingReached: 'Your order qualifies for free delivery.',
    // Shown when the bag was re-checked against the shop on opening the page.
    bagUpdated: 'Your bag was updated:',
    lineRemoved: (title: string, variant: string) =>
      `${title} (${variant}) sold out and was removed.`,
    linePriceChanged: (title: string, variant: string, from: string, to: string) =>
      `${title} (${variant}) changed from ${from} to ${to}.`,
    lineReduced: (title: string, variant: string, available: number) =>
      `${title} (${variant}) — only ${available} left, so the quantity was reduced.`,
    total: 'Total',
    // Two labels for the same row, because before a governorate is picked the
    // bag genuinely does not know what delivery costs — see `checkoutForm`.
    // Calling a figure that excludes delivery "Total" would be a quote the
    // checkout then has to walk back.
    totalBeforeDelivery: 'Total before delivery',
    checkout: 'Checkout',
    redirecting: 'Redirecting to checkout…',
    checkoutFailed: 'Checkout failed.',
    genericError: 'Something went wrong.',
  },
  // Returned by the /checkout-session route, so these reach the shopper as API
  // error text rather than rendered markup — they still need translating.
  checkout: {
    emptyBag: 'Your bag is empty.',
    nothingPurchasable: 'No purchasable items in your bag.',
    couldNotStart: 'Could not start checkout. Is Stripe configured?',
    // Returned with the corrected bag when stock moved while it was sitting there.
    bagChanged: 'Your bag changed while you were away. Please review it before paying.',
    soldOutLine: (title: string, variant: string) =>
      `${title} (${variant}) is no longer available.`,
    reducedLine: (title: string, variant: string, available: number) =>
      `${title} (${variant}) — only ${available} left, so the quantity was reduced.`,
    // Stripe shows these as the delivery method on its checkout page.
    freeShipping: 'Free delivery',
    standardShipping: 'Standard delivery',
  },
  // The checkout page itself: the form a shopper fills in to place an order
  // while card payments are switched off.
  checkoutForm: {
    meta: 'Checkout — Elite Store',
    heading: 'Delivery details',
    subheading:
      'We’ll call you to confirm your order and arrange delivery. You pay in cash when it arrives.',
    contactHeading: 'How we reach you',
    addressHeading: 'Where we deliver',
    fullName: 'Full name',
    fullNamePlaceholder: 'The name to ask for on the phone',
    phone: 'Mobile number',
    phonePlaceholder: '01X XXXX XXXX',
    phoneHint: 'An Egyptian mobile number — this is how we confirm your order.',
    email: 'Email',
    emailHint: 'Your order confirmation is sent here.',
    governorate: 'Governorate',
    governoratePlaceholder: 'Choose your governorate',
    governorateHint: 'Delivery is charged by governorate.',
    city: 'City or area',
    cityPlaceholder: 'e.g. Nasr City, Maadi, Sidi Gaber',
    street: 'Street address',
    streetPlaceholder: 'Street name and number',
    building: 'Building, floor, apartment',
    landmark: 'Nearest landmark',
    landmarkHint: 'Optional — often the thing that actually gets us to your door.',
    notes: 'Delivery notes',
    notesPlaceholder: 'A better time to call, a second number, directions…',
    optional: 'Optional',
    // Sits above the summary, so nobody reaches the button expecting a card form.
    payOnDelivery: 'Pay in cash when your order arrives. Nothing is charged now.',
    deliveryTo: (governorate: string) => `Delivery to ${governorate}`,
    estimate: (time: string) => `Arrives in about ${time}.`,
    // Shown in the delivery row until a governorate is chosen.
    chooseGovernorate: 'Choose a governorate',
    // Written onto the order rather than shown on the form: the shop delivers
    // inside Egypt only, so asking would be a field with one answer. Recorded
    // in the shopper's language, like the governorate name beside it.
    country: 'Egypt',
    submit: 'Place order',
    submitting: 'Placing your order…',
    backToBag: 'Back to your bag',
    emptyHeading: 'Your bag is empty',
    emptyBody: 'Add something to your bag before checking out.',
    // Every governorate has been switched off, or none have been added yet.
    // A form that cannot quote a delivery charge should not take an order.
    noZonesHeading: 'Delivery is unavailable right now',
    noZonesBody: 'We’re not able to take orders at the moment. Please try again later.',
    errors: {
      summary: 'Please check the highlighted fields.',
      required: 'This field is required.',
      tooLong: (max: number) => `Please keep this under ${max} characters.`,
      phone: 'Enter a valid Egyptian mobile number, e.g. 01012345678.',
      email: 'Enter a valid email address.',
      governorateUnavailable:
        'We no longer deliver to that governorate. Please choose another one.',
      failed: 'Your order could not be placed. Please try again.',
    },
  },
  orderConfirmed: {
    eyebrow: 'Order received',
    heading: 'Thank you for your order',
    body: 'We’ve received your order and sent you a copy by email. Our team will call you shortly to confirm it and arrange delivery — you pay in cash when it arrives.',
    orderNumber: (id: number | string) => `Your order number is #${id}`,
    viewOrder: 'View this order',
  },
  account: {
    signInTitle: 'Sign in',
    signInSubtitle: 'Welcome back. Sign in to view your orders.',
    signInMeta: 'Sign in — Elite Store',
    registerTitle: 'Create account',
    registerSubtitle: 'Save your details and track your orders.',
    registerMeta: 'Create account — Elite Store',
    heading: 'Your account',
    signedInAs: 'Signed in as',
    orderHistory: 'Order history',
    backToAccount: 'Back to your account',
    lastName: 'Last name',
    yourDetails: 'Your details',
    saveChanges: 'Save changes',
    saving: 'Saving…',
    saved: 'Saved.',
    profileFailed: 'Could not save your details.',
    changePassword: 'Change password',
    currentPassword: 'Current password',
    passwordChanged: 'Your password has been changed.',
    passwordChangeFailed: 'Could not change your password.',
    currentPasswordWrong: 'That is not your current password.',
    deliveryAddress: 'Delivery address',
    contactDetails: 'Contact details',
    deliveryNotes: 'Delivery notes',
    viewOrder: 'View order',
    noOrders: 'You haven’t placed any orders yet.',
    orderNumber: (id: number | string) => `Order #${id}`,
    itemCount: (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`,
    signOut: 'Sign out',
    signingOut: 'Signing out…',
    email: 'Email',
    password: 'Password',
    firstName: 'First name',
    passwordHint: 'At least 8 characters.',
    signingIn: 'Signing in…',
    creatingAccount: 'Creating account…',
    newHere: 'New here?',
    createOne: 'Create an account',
    haveAccount: 'Already have an account?',
    invalidCredentials: 'Invalid email or password.',
    loginFailed: 'Login failed.',
    createFailed: 'Could not create account.',
    // Shown instead of Payload's "The following field is invalid: email", which
    // reads like the address is malformed rather than already taken.
    emailTaken: 'That email already has an account. Sign in instead, or reset your password.',
    createdPleaseSignIn: 'Account created — please sign in.',
    registrationFailed: 'Registration failed.',
    forgotPassword: 'Forgot your password?',
    forgotTitle: 'Reset password',
    forgotSubtitle: 'Enter your email and we’ll send you a link to set a new password.',
    forgotMeta: 'Reset password — Elite Store',
    sendResetLink: 'Send reset link',
    sendingResetLink: 'Sending…',
    // Deliberately identical whether or not the address exists — a different
    // message would tell a stranger which emails have accounts here.
    resetLinkSent:
      'If an account exists for that email, a reset link is on its way. Check your inbox.',
    resetRequestFailed: 'Could not send the reset link. Please try again.',
    backToSignIn: 'Back to sign in',
    resetTitle: 'Choose a new password',
    resetSubtitle: 'Pick a password you haven’t used before.',
    resetMeta: 'Choose a new password — Elite Store',
    newPassword: 'New password',
    confirmPassword: 'Confirm password',
    passwordsDoNotMatch: 'Those passwords don’t match.',
    updatePassword: 'Update password',
    updatingPassword: 'Updating…',
    resetFailed: 'Could not reset your password. The link may have expired.',
    resetTokenMissing: 'This reset link is invalid. Request a new one.',
    requestNewLink: 'Request a new link',
  },
  orderStatus: {
    pending: 'Awaiting confirmation',
    confirmed: 'Confirmed',
    shipped: 'Out for delivery',
    paid: 'Paid',
    fulfilled: 'Delivered',
    cancelled: 'Cancelled',
  },
  footer: {
    tagline: 'Modern wardrobe staples, thoughtfully made to last.',
    shopAll: 'Shop all',
    // Heads the column of every category in the shop. The list itself comes
    // from the panel, so adding a category adds a link here.
    shopByCategory: 'Shop by category',
    // Names that same list for a screen reader in the minimal footer, which
    // has no visible heading over it.
    categoriesLabel: 'Categories',
    explore: 'Explore',
    contact: 'Contact us',
    // Names the row of social icons. Each icon carries its own network name;
    // this is what tells a screen reader what the group of them is for.
    followUs: 'Follow us',
    // `brand` comes from Site Settings in the admin panel, so renaming the shop
    // there updates the copyright line too.
    // Also used to seed the editable copyright field in Site Settings, where
    // the arguments arrive as the literal tokens `{year}` and `{brand}`.
    rights: (year: number | string, brand: string) => `© ${year} ${brand}. All rights reserved.`,
  },
  /**
   * The contact page and its form.
   *
   * `heading` and `intro` double as the starting text in Site Settings →
   * Contact, so an editor opens the tab on the real wording rather than an
   * empty box. Whatever they save wins; these stay as the fallback.
   */
  contact: {
    heading: 'Contact us',
    intro:
      'Questions about an order, a size, or anything else — write to us and we will get back to you.',
    formHeading: 'Send a message',
    callUs: 'Call us',
    whatsapp: 'WhatsApp',
    optional: 'Optional',
    send: 'Send message',
    sending: 'Sending…',
    sentHeading: 'Thank you — your message is with us.',
    sentBody: 'We have your message and will reply to the email address you gave us.',
    sendAnother: 'Send another message',
    fields: {
      name: 'Your name',
      email: 'Email address',
      phone: 'Phone number',
      subject: 'Subject',
      message: 'Message',
    },
    errors: {
      required: 'This field is required.',
      email: 'Enter a valid email address.',
      tooLong: (max: number) => `Keep this under ${max} characters.`,
      tooShort: (min: number) => `Please write at least ${min} characters.`,
      // The rate limit. Deliberately vague about the exact allowance — the
      // number is a detail only somebody probing it would want.
      tooMany: 'You have sent several messages already. Please try again a little later.',
      failed: 'Your message could not be sent. Please try again.',
      network: 'We could not reach the shop. Check your connection and try again.',
    },
  },
  // Variant colors are stored once (in English) so filtering, the cart, and
  // Stripe all agree on one canonical value — only the display name is translated.
  colors: {
    white: 'White',
    black: 'Black',
    navy: 'Navy',
    blue: 'Blue',
    indigo: 'Indigo',
    grey: 'Grey',
    gray: 'Gray',
    charcoal: 'Charcoal',
    sand: 'Sand',
    beige: 'Beige',
    cream: 'Cream',
    khaki: 'Khaki',
    brown: 'Brown',
    olive: 'Olive',
    green: 'Green',
    red: 'Red',
    pink: 'Pink',
    yellow: 'Yellow',
    orange: 'Orange',
    purple: 'Purple',
  } as Record<string, string>,
}

export type Dictionary = typeof en
