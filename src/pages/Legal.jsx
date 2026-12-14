import { Link, NavLink } from 'react-router-dom'

const UPDATED = '14 December 2026'
const EMAIL = 'hello@velora.ng'

const PAGES = [
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/delivery-returns', label: 'Delivery and returns' },
]

function LegalPage({ kicker, title, intro, sections }) {
  return (
    <div className="wrap page pb-10 pt-8 md:pt-14">
      <nav className="no-scrollbar -mx-4 mb-10 flex gap-2 overflow-x-auto px-4" aria-label="Store policies">
        {PAGES.map((p) => (
          <NavLink
            key={p.to}
            to={p.to}
            className={({ isActive }) =>
              `shrink-0 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                isActive ? 'border-ink bg-ink text-cream' : 'border-line text-body hover:border-ink'
              }`
            }
          >
            {p.label}
          </NavLink>
        ))}
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-20">
        <header className="lg:sticky lg:top-28 lg:self-start">
          <div className="kicker text-muted">{kicker}</div>
          <h1 className="display mt-3 text-[44px] leading-[0.95] md:text-6xl">{title}</h1>
          <p className="mt-5 max-w-md leading-relaxed text-body">{intro}</p>
          <p className="num mt-6 text-[12px] text-muted">Last updated {UPDATED}</p>
        </header>

        <div className="max-w-2xl">
          {sections.map((s, i) => (
            <section key={s.title} className="border-t border-line py-8 first:border-t-0 first:pt-0">
              <div className="flex items-baseline gap-4">
                <span className="num w-6 shrink-0 text-[11px] text-muted">{String(i + 1).padStart(2, '0')}</span>
                <div className="min-w-0">
                  <h2 className="display text-[26px] leading-tight">{s.title}</h2>
                  <div className="mt-3 space-y-3 leading-relaxed text-body">{s.body}</div>
                </div>
              </div>
            </section>
          ))}

          <div className="mt-4 rounded-[24px] bg-stone/60 p-6">
            <div className="font-semibold text-ink">Questions?</div>
            <p className="mt-1 text-body">
              Email us at{' '}
              <a href={`mailto:${EMAIL}`} className="underline underline-offset-4 hover:text-accent">{EMAIL}</a>{' '}
              and a real person will reply within one working day.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

const List = ({ items }) => (
  <ul className="space-y-2">
    {items.map((t) => (
      <li key={t} className="flex gap-3">
        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brass" />
        <span>{t}</span>
      </li>
    ))}
  </ul>
)

export function Privacy() {
  return (
    <LegalPage
      kicker="Privacy policy"
      title="Your details, handled with care"
      intro="This explains what VELORA collects when you shop with us, why we need it, and the choices you have. We only ask for what it takes to get your order to you."
      sections={[
        {
          title: 'What we collect',
          body: (
            <List
              items={[
                'Account details: your name, email address and password. Passwords are encrypted and we can never see them.',
                'Delivery details: your phone number, address, city and state.',
                'Orders: what you bought, when, and its delivery status.',
                'Saved items and reviews you choose to leave.',
              ]}
            />
          ),
        },
        {
          title: 'Card payments',
          body: (
            <p>
              Payments are processed by Paystack. Your card number, expiry date and CVV go straight to Paystack and never touch
              VELORA's servers, so we never see or store them. We only receive a payment reference and whether the payment succeeded.
            </p>
          ),
        },
        {
          title: 'How we use it',
          body: (
            <List
              items={[
                'To process, deliver and track your orders.',
                'To keep your account, bag and saved items in sync across your devices.',
                'To contact you about an order, a delivery or a problem with a payment.',
                'To send news and offers, only if you sign up for them. You can unsubscribe at any time.',
              ]}
            />
          ),
        },
        {
          title: 'Who we share it with',
          body: (
            <>
              <p>We never sell your details. We only share what's needed with the services that help us run the store:</p>
              <List
                items={[
                  'Paystack, to take payments.',
                  'Our delivery partners, who receive your name, phone number and address to deliver your order.',
                  'Supabase, which securely hosts our database and accounts.',
                ]}
              />
            </>
          ),
        },
        {
          title: 'How we keep it safe',
          body: (
            <p>
              Your data is stored in a secured database where each customer can only ever see their own account, orders and saved
              items. Staff access is limited to what's needed to fulfil orders.
            </p>
          ),
        },
        {
          title: 'Your rights',
          body: (
            <p>
              Under the Nigeria Data Protection Act 2023 you can ask to see the personal data we hold about you, correct it, or have
              your account deleted. Email us and we'll respond within 30 days. We keep order records for as long as the law requires
              for tax and accounting.
            </p>
          ),
        },
        {
          title: 'Cookies and storage',
          body: (
            <p>
              We use your browser's storage to keep you signed in and to remember your bag. We don't use advertising trackers.
            </p>
          ),
        },
      ]}
    />
  )
}

export function Terms() {
  return (
    <LegalPage
      kicker="Terms of sale"
      title="The fine print, kept plain"
      intro="These terms apply when you create an account or buy from VELORA. By placing an order, you agree to them."
      sections={[
        {
          title: 'Your account',
          body: (
            <p>
              Keep your password private, as you're responsible for orders placed from your account. You need to be 18 or over, or
              have a parent or guardian's permission, to place an order.
            </p>
          ),
        },
        {
          title: 'Prices',
          body: (
            <p>
              All prices are in Naira and include VAT where it applies. Delivery is shown separately at checkout. The price you pay is
              the one confirmed at checkout, which is always checked against our system, even if a page was open from earlier.
            </p>
          ),
        },
        {
          title: 'Stock and placing an order',
          body: (
            <>
              <p>
                When you start paying, we hold your items for 30 minutes. If payment isn't completed in that time, or you close the
                payment window, the items are released for other customers.
              </p>
              <p>
                Your order is confirmed once payment succeeds and you see your order number. In the rare case that we can't fulfil an
                item, we'll contact you and refund it in full.
              </p>
            </>
          ),
        },
        {
          title: 'Promo codes',
          body: (
            <p>
              Codes can have an end date, a minimum spend or a usage limit, and only one code can be used per order. Codes have no cash
              value and can't be applied to past orders.
            </p>
          ),
        },
        {
          title: 'Payment',
          body: (
            <p>
              We accept cards, bank transfer and other methods offered by Paystack. We don't store your card details. See our{' '}
              <Link to="/privacy" className="underline underline-offset-4 hover:text-accent">privacy policy</Link> for more.
            </p>
          ),
        },
        {
          title: 'Delivery and returns',
          body: (
            <p>
              Delivery times, fees and how to return an item are set out on our{' '}
              <Link to="/delivery-returns" className="underline underline-offset-4 hover:text-accent">delivery and returns</Link> page.
            </p>
          ),
        },
        {
          title: 'Changes to these terms',
          body: (
            <p>We may update these terms from time to time. The version that applies is the one shown when you placed your order.</p>
          ),
        },
      ]}
    />
  )
}

export function DeliveryReturns() {
  return (
    <LegalPage
      kicker="Delivery and returns"
      title="Getting it to you, and back if it's not right"
      intro="We deliver across all 36 states and the FCT. If something doesn't fit or isn't what you hoped, you have 14 days to send it back."
      sections={[
        {
          title: 'Delivery options',
          body: (
            <div className="overflow-hidden rounded-[18px] border border-line">
              <table className="w-full text-left text-[15px]">
                <thead className="bg-stone/60 text-[12px] uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Option</th>
                    <th className="px-4 py-3 font-semibold">Time</th>
                    <th className="px-4 py-3 text-right font-semibold">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="px-4 py-3">Standard</td>
                    <td className="px-4 py-3">3 to 5 working days</td>
                    <td className="num px-4 py-3 text-right">₦3,500</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">Standard over ₦100,000</td>
                    <td className="px-4 py-3">3 to 5 working days</td>
                    <td className="num px-4 py-3 text-right text-ok">Free</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">Express</td>
                    <td className="px-4 py-3">1 to 2 working days</td>
                    <td className="num px-4 py-3 text-right">₦5,000</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ),
        },
        {
          title: 'Tracking your order',
          body: (
            <p>
              Every order has a timeline in{' '}
              <Link to="/account" className="underline underline-offset-4 hover:text-accent">your account</Link>, from Processing to
              Confirmed, Shipped, Out for delivery and Delivered. Our courier will call the number you gave before they arrive.
            </p>
          ),
        },
        {
          title: '14 day returns',
          body: (
            <>
              <p>You can return most items within 14 days of delivery for a full refund, as long as they are:</p>
              <List
                items={[
                  'Unworn and unwashed, with the original tags still attached.',
                  'In the original packaging, where there was one.',
                ]}
              />
              <p>Items marked as final sale can't be returned unless they arrive faulty.</p>
            </>
          ),
        },
        {
          title: 'How to return',
          body: (
            <List
              items={[
                `Email ${EMAIL} with your order number and the items you're returning.`,
                "We'll reply with a return address or arrange a pickup in Abuja.",
                'Once we receive and check the item, we refund you within 5 working days, to the card or account you paid with.',
              ]}
            />
          ),
        },
        {
          title: 'Faulty or wrong items',
          body: (
            <p>
              If an item arrives damaged, faulty or isn't what you ordered, tell us within 48 hours with a photo. We'll replace it or
              refund it in full, and cover the return delivery cost.
            </p>
          ),
        },
        {
          title: 'Exchanges',
          body: (
            <p>
              Need a different size? Return the original and place a new order. It's the fastest way to make sure your size is still in
              stock.
            </p>
          ),
        },
      ]}
    />
  )
}
