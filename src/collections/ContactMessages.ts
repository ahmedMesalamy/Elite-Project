import type { CollectionConfig } from 'payload'

/**
 * Messages sent from the contact page.
 *
 * The point of storing them is that email is best-effort and a message is not.
 * SMTP goes down, credentials expire, a mailbox fills up, a message lands in
 * spam — and in every one of those cases the shopper has been told their
 * message was sent. Writing the row first means the message exists in the
 * panel whatever the mail server does with it, which is the same reasoning the
 * shop already applies to orders.
 *
 * `emailed` records which way it went, so a shop that stops receiving mail can
 * see that rather than assume nobody has written.
 *
 * Nothing here is editable by a shopper: the row is written by
 * `/contact-message` through the Local API, which bypasses access control.
 * Everything below is about what staff can do with it afterwards.
 */
export const ContactMessages: CollectionConfig = {
  slug: 'contact-messages',
  defaultSort: '-createdAt',
  labels: {
    singular: { en: 'Message', ar: 'رسالة' },
    plural: { en: 'Messages', ar: 'الرسائل' },
  },
  admin: {
    useAsTitle: 'subject',
    defaultColumns: ['subject', 'name', 'email', 'handled', 'createdAt'],
    group: { en: 'Shop', ar: 'المتجر' },
    description: {
      en: 'Everything sent through the contact page, newest first. Each one is emailed to you as it arrives and kept here as well, so a message is never lost to a mail server having a bad day. Tick “Dealt with” once you have replied.',
      ar: 'كل ما يُرسل عبر صفحة الاتصال، الأحدث أولًا. تصلك كل رسالة بالبريد فور ورودها وتُحفظ هنا أيضًا، فلا تضيع رسالة بسبب عطل في خادم البريد. فعّل «تم التعامل معها» بعد ردّك.',
    },
  },
  access: {
    // Staff only. These carry a member of the public's name, email and
    // whatever they chose to write, so there is no version of this a customer
    // account should be able to read.
    read: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    // Written by our own route handler via the Local API, which bypasses this.
    // Closing it shuts the REST endpoint, so the only way in is the form —
    // where the rate limit and the honeypot are.
    create: () => false,
    // Marking one dealt with, and adding a note, is the whole workflow.
    update: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    delete: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          label: { en: 'Name', ar: 'الاسم' },
        },
        {
          name: 'email',
          type: 'email',
          required: true,
          index: true,
          label: { en: 'Email', ar: 'البريد الإلكتروني' },
          admin: {
            description: {
              en: 'The reply-to on the email you were sent, so replying in your mail client reaches them directly.',
              ar: 'هو عنوان الرد في الرسالة التي وصلتك، فالرد من بريدك يصل إليهم مباشرة.',
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'phone',
          type: 'text',
          label: { en: 'Phone', ar: 'الهاتف' },
          admin: {
            description: {
              en: 'Optional — the form does not insist on one.',
              ar: 'اختياري — النموذج لا يشترطه.',
            },
          },
        },
        {
          name: 'subject',
          type: 'text',
          required: true,
          label: { en: 'Subject', ar: 'الموضوع' },
        },
      ],
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
      label: { en: 'Message', ar: 'الرسالة' },
    },
    {
      name: 'handled',
      type: 'checkbox',
      defaultValue: false,
      label: { en: 'Dealt with', ar: 'تم التعامل معها' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'Your own marker. Nothing is sent when you tick it.',
          ar: 'علامة لك وحدك. لا يُرسل شيء عند تفعيلها.',
        },
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      label: { en: 'Internal note', ar: 'ملاحظة داخلية' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'Never shown to the sender.',
          ar: 'لا تُعرض للمُرسِل أبدًا.',
        },
      },
    },
    {
      name: 'locale',
      type: 'select',
      defaultValue: 'en',
      options: [
        { label: 'English', value: 'en' },
        { label: 'العربية', value: 'ar' },
      ],
      label: { en: 'Written in', ar: 'لغة الكتابة' },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: {
          en: 'Which language the shopper was browsing in — a good guess at which one to reply in.',
          ar: 'اللغة التي كان المتسوّق يتصفّح بها — دلالة جيدة على لغة الرد.',
        },
      },
    },
    {
      name: 'emailed',
      type: 'checkbox',
      defaultValue: false,
      label: { en: 'Emailed to you', ar: 'أُرسلت إليك بالبريد' },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: {
          en: 'Unticked means the message reached the shop but the email did not leave — check the SMTP settings. The message itself is safe here either way.',
          ar: 'عدم التفعيل يعني أن الرسالة وصلت المتجر لكن البريد لم يُرسل — راجع إعدادات SMTP. أما الرسالة نفسها فمحفوظة هنا في الحالتين.',
        },
      },
    },
  ],
}
