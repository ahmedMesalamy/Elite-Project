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
  orderConfirmed: {
    eyebrow: 'Order confirmed',
    heading: 'Thank you for your order',
    body: 'Your payment was successful and your order has been recorded. You can review it any time in the admin dashboard.',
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
    pending: 'Pending payment',
    paid: 'Paid',
    fulfilled: 'Fulfilled',
    cancelled: 'Cancelled',
  },
  footer: {
    tagline: 'Modern wardrobe staples, thoughtfully made to last.',
    shopAll: 'Shop all',
    // Names the row of social icons. Each icon carries its own network name;
    // this is what tells a screen reader what the group of them is for.
    followUs: 'Follow us',
    // `brand` comes from Site Settings in the admin panel, so renaming the shop
    // there updates the copyright line too.
    // Also used to seed the editable copyright field in Site Settings, where
    // the arguments arrive as the literal tokens `{year}` and `{brand}`.
    rights: (year: number | string, brand: string) => `© ${year} ${brand}. All rights reserved.`,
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
