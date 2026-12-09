export const DEFAULT_TERMS_HTML = `
<h2>1. Acceptance of Terms</h2>
<p>By accessing, browsing, purchasing from, or registering a vendor storefront on Globexmall ("the Platform"), you agree to be bound by these Terms and Conditions and all applicable laws and regulations of the Federal Republic of Nigeria.</p>

<h2>2. Marketplace Escrow &amp; Order Confirmation</h2>
<ol>
  <li><strong>Escrow Protection:</strong> All customer payments are processed securely via our licensed payment partners and held in platform escrow until order fulfillment.</li>
  <li><strong>Delivery Confirmation:</strong> Once a vendor marks an order as delivered, the customer has 24 hours to confirm receipt in good condition or raise a dispute.</li>
  <li><strong>Automated Release:</strong> If no dispute is logged within the 24-hour confirmation window, funds are automatically released from escrow to the vendor's withdrawable balance.</li>
</ol>

<h2>3. Vendor Obligations &amp; Platform Fees</h2>
<ol>
  <li><strong>Accurate Listings:</strong> Vendors must provide truthful descriptions, clear imagery, accurate stock counts, and valid 36-state shipping rates.</li>
  <li><strong>Platform Commission:</strong> A customer-side platform service fee is added to vendor storefront prices to cover escrow protection, payment processing, and infrastructure. On the current subscription plans that fee is 5% (Kiosk), 4.5% (Minimart), 4% (Supermart), and 3.5% (Mall), and the rate applied to a listing is the rate on the vendor's active plan.</li>
  <li><strong>Prohibited Items &amp; Automatic Store Suspension:</strong> The listing, sale, or distribution of pharmaceutical products (including prescription drugs, over-the-counter medications, and regulated medical consumables), sex toys or adult novelty items, weapons (including firearms, ammunition, knives, and self-defense weapons), counterfeit goods, illegal substances, or any harmful, hazardous, or restricted products is strictly prohibited. Any storefront found listing or selling such items will be <strong>automatically suspended without prior notice</strong>, and any pending payouts may be withheld pending compliance review.</li>
  <li><strong>Payout Settlement:</strong> Verified vendors may withdraw cleared balances directly to their validated Nigerian bank account.</li>
</ol>

<h2>4. Returns, Refunds &amp; Dispute Resolution Evidence</h2>
<p>Customers may request a return or dispute an order within 24 hours of delivery if the item received is damaged, defective, incomplete, or materially different from the product listing. Platform administrators reserve the right to mediate disputes and issue refunds or release funds from held escrow balances where warranted.</p>
<p>To ensure fair and verifiable adjudication of disputes, both vendors and customers are strongly advised to capture unedited video evidence as follows:</p>
<ol>
  <li><strong>Vendor Packaging Video:</strong> Vendors are advised to record a clear video showing the item's working condition, serial or identifying details, protective packaging, and sealed parcel prior to courier handover.</li>
  <li><strong>Customer Unboxing Video:</strong> Customers are advised to record a clear video starting <em>before</em> opening or breaking the outer courier seal/tamper tape, showing the intact package label, full unboxing, and immediate inspection of the item.</li>
  <li><strong>Continuous, Unedited Recording Requirement:</strong> Any video submitted for dispute resolution <strong>must be a single, continuous, full-length recording</strong>. Spliced, trimmed, paused, or edited ("cut-and-join") videos compromise evidentiary integrity and may be rejected during administrative review.</li>
</ol>

<h2>5. Limitation of Liability</h2>
<p>Globexmall operates as a multi-vendor marketplace infrastructure provider. While we verify vendor settlement accounts and enforce escrow safeguards, each independent vendor is solely responsible for the quality, legality, and fulfillment of the products listed on their storefront.</p>
`;

export const DEFAULT_PRIVACY_HTML = `
<h2>1. Overview &amp; Regulatory Compliance</h2>
<p>Globexmall respects your privacy and is committed to protecting your personal data in accordance with the Nigeria Data Protection Act (NDPA). This Privacy Policy explains how we collect, use, store, and safeguard information across our main marketplace and vendor storefronts.</p>

<h2>2. Information We Collect</h2>
<ol>
  <li><strong>Account &amp; Profile Data:</strong> Name, email address, phone number, and securely hashed authentication credentials.</li>
  <li><strong>Order &amp; Delivery Data:</strong> Shipping addresses, selected product variants, order history, and shipment tracking logs.</li>
  <li><strong>Vendor Verification &amp; Settlement Data:</strong> Business name, storefront slug, contact details, and validated bank account details required for payouts.</li>
  <li><strong>Payment Metadata:</strong> Transaction references and payment status confirmations from our CBN-licensed payment processors (including Paystack and Monnify). We never store raw debit or credit card numbers on our servers.</li>
</ol>

<h2>Vendor KYC Identity Verification &amp; NDPA Data Protection</h2>
<p>
  In compliance with the <strong>Nigeria Data Protection Act (NDPA 2023)</strong>, Central Bank of Nigeria (CBN) anti-fraud directives, and Know-Your-Customer (KYC) obligations, vendors requesting wallet payouts undergo tiered identity verification:
</p>
<ul>
  <li><strong>Tier 1 (Payouts up to ₦50,000):</strong> Verification of your 11-digit Bank Verification Number (BVN) against your registered settlement bank account.</li>
  <li><strong>Tier 2 (Payouts above ₦50,000):</strong> Verification of your 11-digit National Identification Number (NIN) against your registered settlement account holder name.</li>
  <li><strong>Data Security &amp; Access Controls:</strong> Raw BVN and NIN identifiers are never stored in plain text or exposed in standard API responses. They are strongly encrypted at rest, masked to the last four digits in account views, and restricted to authorized compliance personnel under strict access controls and audit logging.</li>
</ul>

<h2>3. How We Use Your Information</h2>
<ol>
  <li>To process customer orders, calculate state-specific delivery fees, and coordinate fulfillment.</li>
  <li>To operate escrow holds, verify vendor bank accounts, and disburse vendor payouts.</li>
  <li>To send transactional order notifications, shipment updates, and security alerts.</li>
  <li>To detect fraud, prevent abuse, and comply with financial and regulatory obligations.</li>
</ol>

<h2>4. Data Sharing &amp; Third-Party Processors</h2>
<p>We only share necessary order details with the specific vendor fulfilling your purchase and with trusted, regulated infrastructure providers (such as our licensed payment partners Paystack and Monnify, identity verification partners, and cloud hosting providers) strictly to deliver platform services. We do not sell your personal information to third parties.</p>

<h2>5. Account Deletion, Financial Record Retention &amp; Your Rights</h2>
<p>You may access, update, or request permanent deletion of your account from your dashboard or by contacting our official support channels. When an account is deleted:</p>
<ol>
  <li><strong>Profile &amp; Storefront Erasure:</strong> Your active user profile, login credentials, saved delivery addresses, unused store credit coupons, and storefront listings/media are permanently deleted.</li>
  <li><strong>Retention of Financial &amp; Transaction Records:</strong> In accordance with statutory accounting, tax, anti-fraud, and financial audit obligations permitted under the NDPA, historical transaction records—including completed or paid orders, order fulfillment snapshots, escrow ledgers, and vendor payout/withdrawal records—are <strong>not deleted</strong> upon account closure. Instead, they are detached from your active user profile and preserved strictly for financial reconciliation, legal compliance, and audit purposes.</li>
</ol>
`;
