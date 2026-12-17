"""Generate the Contoso corporate policy corpus (for Blob + Skills Pipeline + Vector Lab)
and two SharePoint .docx files (one All-Staff, one Restricted M&A / Executive Compensation).
"""
from __future__ import annotations

from pathlib import Path
from docx import Document

ROOT = Path(__file__).resolve().parent.parent
POLICIES_DIR = ROOT / "data" / "policies"
SHAREPOINT_DIR = ROOT / "data" / "sharepoint"

POLICY_DOCS: list[dict[str, str]] = [
    {
        "filename": "01_travel_and_expense_policy.txt",
        "title": "Contoso Global Travel and Expense Policy (FY2026-2027)",
        "department": "Finance",
        "doc_type": "Policy",
        "content": """CONTOSO GLOBAL TRAVEL AND EXPENSE POLICY (FY2026-2027)
Document ID: FIN-TE-2026-04 | Effective Date: July 1, 2026 | Owner: Corporate Treasury

1. PURPOSE AND SCOPE
This policy governs all business travel, lodging, meals, ground transport, and client entertainment expenses incurred by Contoso employees, contractors, and executives worldwide. All travel must be booked through the Contoso Concur portal at least 14 calendar days prior to departure for domestic flights and 21 calendar days prior for international itineraries.

2. AIRFARE GUIDELINES
- Flights under 6 hours total block time must be booked in Economy or Main Cabin.
- Flights between 6 and 9 hours may be booked in Premium Economy with manager pre-approval.
- Intercontinental flights exceeding 9 hours block time are eligible for Business Class for Senior Directors and above, or for any employee traveling directly to a customer keynote presentation within 12 hours of arrival.
- Unused flight credits remain corporate property and must be applied to subsequent Contoso trips before booking new tickets.

3. LODGING AND PER DIEM LIMITS
Hotel nightly rate caps (excluding local occupancy taxes):
- Tier 1 Cities (Sydney, New York, London, San Francisco, Tokyo, Singapore): up to USD $340 per night.
- Tier 2 Cities (Melbourne, Seattle, Austin, Dublin, Toronto, Amsterdam): up to USD $255 per night.
- Tier 3 Cities (All other locations): up to USD $190 per night.
Daily meal per diem is capped at USD $95/day in Tier 1 cities and USD $75/day elsewhere. Itemized receipts are mandatory for any single expense exceeding USD $25. Alcohol is reimbursable only during approved customer dinners (maximum two drinks per attendee) and never on solo travel.

4. GROUND TRANSPORTATION AND RAIL
Rail travel is strongly encouraged for regional corridors under 4 hours (for example, London-Paris or Sydney-Canberra). Rideshare services (Uber, Lyft) are reimbursable for airport transfers and client site visits; luxury tiers (Uber Black) require VP approval unless traveling with C-level external guests. Personal vehicle mileage is reimbursed at the current IRS/ATO statutory rate.

5. EXPENSE SUBMISSION AND AUDIT
Expense reports must be submitted within 15 business days of trip completion. Reports submitted after 45 days require Finance Controller exception sign-off. Contoso runs automated anomaly detection on duplicate receipts, weekend charges, and split transactions. Fraudulent submissions result in immediate disciplinary review.""",
    },
    {
        "filename": "02_remote_and_hybrid_work_policy.txt",
        "title": "Contoso Hybrid Work and Distributed Collaboration Policy",
        "department": "People & HR",
        "doc_type": "Policy",
        "content": """CONTOSO HYBRID WORK AND DISTRIBUTED COLLABORATION POLICY
Document ID: HR-HW-2026-02 | Effective Date: August 1, 2026 | Owner: Chief People Officer

1. HYBRID WORK MODEL
Contoso operates a structured hybrid model designed to balance deep individual focus with high-bandwidth team collaboration. Employees assigned to a hub office (Sydney, Seattle, London, or Dublin) are expected in-office on core collaboration days: Tuesday, Wednesday, and Thursday. Monday and Friday are designated flexible focus days where remote work is encouraged.

2. HOME OFFICE EQUIPMENT STIPEND
All full-time employees receive a one-time USD $1,500 ergonomic home-office setup allowance upon hire, plus a recurring USD $600 refresh stipend every 24 months. Eligible items include standing desks, ergonomic chairs, external 4K monitors, mechanical keyboards, lighting, and acoustic panels. High-speed home internet is reimbursed up to USD $85 per month via payroll allowance.

3. WORK FROM ANYWHERE (WFA) PROGRAM
Full-time employees with at least 6 months of tenure may work remotely from an approved international or domestic location for up to 4 weeks (20 business days) per calendar year. Requests must be logged in Workday at least 30 days in advance so Global Mobility can verify tax nexus, visa compliance, and export-control restrictions. Working from sanctioned jurisdictions or countries without a Contoso payroll entity requires Legal pre-clearance.

4. CORE HOURS AND ASYNC NORMS
Teams spanning multiple time zones maintain a 4-hour daily overlap window and default to asynchronous written design docs for architectural decisions. Meetings exceeding 30 minutes must include a written agenda circulated 24 hours in advance. No internal recurring meetings may be scheduled on Friday afternoons local time.""",
    },
    {
        "filename": "03_parental_and_family_leave_policy.txt",
        "title": "Contoso Global Parental, Caregiver, and Bereavement Leave Policy",
        "department": "People & HR",
        "doc_type": "Policy",
        "content": """CONTOSO GLOBAL PARENTAL, CAREGIVER, AND BEREAVEMENT LEAVE POLICY
Document ID: HR-PL-2026-01 | Effective Date: January 1, 2026 | Owner: Global Benefits

1. PAID PARENTAL LEAVE
Contoso provides 20 weeks of 100% paid parental leave for all eligible full-time employees following the birth, adoption, or foster placement of a child, regardless of gender or primary/secondary caregiver designation. Birthing parents receive an additional 6 weeks of paid medical recovery leave (26 weeks total).

2. FLEXIBLE RETURN-TO-WORK RAMP
Parental leave may be taken continuously or split into up to two blocks within 12 months of the qualifying event. Upon returning, employees may elect a 4-week "Gradual Ramp" working 60% hours at 100% pay to ease the transition back into full-time responsibilities.

3. FAMILY CAREGIVER AND BEREAVEMENT LEAVE
- Caregiver Leave: Up to 6 weeks of paid leave per rolling 12-month period to care for an immediate family member with a serious medical condition.
- Bereavement Leave: Up to 20 business days of paid leave following the loss of an immediate family member (partner, child, parent, sibling) and 5 business days for extended family.
- Fertility and Family-Building Support: Up to USD $35,000 lifetime reimbursement through Carrot Fertility for IVF, adoption agency fees, surrogacy, or egg/sperm preservation.""",
    },
    {
        "filename": "04_information_security_and_device_policy.txt",
        "title": "Contoso Information Security, Zero Trust, and Endpoint Policy",
        "department": "Security",
        "doc_type": "Policy",
        "content": """CONTOSO INFORMATION SECURITY, ZERO TRUST, AND ENDPOINT POLICY
Document ID: SEC-ZT-2026-09 | Effective Date: September 1, 2026 | Owner: CISO Office

1. ZERO TRUST IDENTITY AND AUTHENTICATION
All access to Contoso corporate applications, Azure subscriptions, and Microsoft 365 data requires phishing-resistant MFA using FIDO2 security keys or Windows Hello for Business / macOS Platform SSO. SMS and voice-call MFA are permanently disabled across the tenant. Legacy basic authentication and long-lived static API keys are prohibited in production services; workloads must use Microsoft Entra Managed Identities.

2. DATA CLASSIFICATION AND PURVIEW LABELS
Every document stored in SharePoint, OneDrive, or Azure Storage must carry a Microsoft Purview sensitivity label:
- Public: Approved for external marketing and public web publishing.
- General: Standard internal business information (default label).
- Confidential: Restricted to named teams or departments; encrypted with RMS.
- Highly Confidential (Restricted): Board materials, M&A negotiations, executive compensation, and unannounced financials. Access is strictly need-to-know with watermarking and no external sharing.

3. AI AND GENERATIVE MODEL USAGE
Employees must never paste Confidential or Highly Confidential customer data, source code, or M&A materials into consumer AI chatbots. Only enterprise-governed Microsoft Foundry deployments and M365 Copilot with tenant data boundary protection and Purview label enforcement are authorized. AI agents accessing SharePoint must enforce query-time user-delegated security trimming so users never see documents outside their ACLs.

4. ENDPOINT MANAGEMENT AND INCIDENT REPORTING
Corporate laptops must run Microsoft Intune MDM with full-disk encryption (BitLocker/FileVault) and Defender for Endpoint. Suspected phishing, lost devices, or accidental data exposure must be reported to secops@contoso.com or the #sec-incident channel within 1 hour of discovery.""",
    },
    {
        "filename": "05_equity_and_compensation_framework.txt",
        "title": "Contoso Total Rewards, Base Salary Bands, and Equity Vesting Guide",
        "department": "People & HR",
        "doc_type": "Guide",
        "content": """CONTOSO TOTAL REWARDS, BASE SALARY BANDS, AND EQUITY VESTING GUIDE
Document ID: HR-TR-2026-07 | Effective Date: July 1, 2026 | Owner: Compensation Committee

1. COMPENSATION PHILOSOPHY
Contoso benchmarks base salaries to the 65th percentile and total direct compensation (base + annual performance bonus + equity) to the 75th percentile of peer cloud-software companies in each geographic tier. Compensation bands are reviewed annually every April.

2. ANNUAL PERFORMANCE BONUS TARGETS
- Individual Contributor Levels IC1-IC3: 10% target bonus
- Senior & Staff Levels IC4-IC5: 15% target bonus
- Principal & Engineering Manager M1-M2: 20% target bonus
- Director & Senior Director: 25%-30% target bonus
Actual payouts are multiplied by the Company Performance Factor (0.0x to 1.5x based on ARR growth and operating margin) and Individual Impact Rating.

3. RESTRICTED STOCK UNIT (RSU) VESTING SCHEDULE
New-hire RSU grants vest over 4 years: 25% on the first anniversary of the start date (1-year cliff), followed by 6.25% quarterly over the remaining 12 quarters. Annual refresher grants awarded during the May merit cycle vest quarterly over 4 years with no cliff.

4. EMPLOYEE STOCK PURCHASE PLAN (ESPP)
Eligible employees may contribute 1% to 15% of base salary to purchase Contoso shares at a 15% discount with a 6-month lookback provision, subject to the statutory USD $25,000 annual IRS Section 423 fair-market-value cap. Executive retention grants and M&A-specific compensation packages are governed separately under Board-approved confidential resolutions.""",
    },
    {
        "filename": "06_vendor_procurement_and_software_approval.txt",
        "title": "Contoso Vendor Procurement, SaaS Onboarding, and Spend Thresholds",
        "department": "Finance",
        "doc_type": "Policy",
        "content": """CONTOSO VENDOR PROCUREMENT, SAAS ONBOARDING, AND SPEND THRESHOLDS
Document ID: FIN-PR-2026-03 | Effective Date: March 15, 2026 | Owner: Strategic Sourcing

1. SPEND APPROVAL THRESHOLDS
All third-party software, consulting, and hardware purchases require a Purchase Order (PO) before work begins or contracts are signed:
- Under USD $10,000/year: Cost-center Manager approval + automated SaaS catalog check.
- USD $10,000 to USD $50,000/year: Department VP approval + Security Questionnaire (SIG Lite).
- USD $50,000 to USD $250,000/year: Competitive RFP (minimum 3 bids), Legal redline, SOC 2 Type II review, and Finance Director sign-off.
- Over USD $250,000/year: CFO and General Counsel sign-off; Board Audit Committee notification if multi-year commitment exceeds USD $1,000,000.

2. SHADOW IT AND SAAS SECURITY REVIEW
Expensing recurring SaaS tools on corporate credit cards to bypass procurement is strictly prohibited. Any tool that processes customer PII, employee data, or source code must complete a Privacy Impact Assessment (PIA) and support Microsoft Entra ID SAML/OIDC Single Sign-On before production rollout.

3. PAYMENT TERMS AND INVOICING
Standard vendor payment terms are Net 45 days from receipt of an undisputed invoice referencing a valid PO number. Small-business certified suppliers qualify for accelerated Net 15 terms.""",
    },
    {
        "filename": "07_cloud_incident_response_runbook.txt",
        "title": "Contoso Production Cloud Incident Response and Severity Runbook",
        "department": "Engineering",
        "doc_type": "Runbook",
        "content": """CONTOSO PRODUCTION CLOUD INCIDENT RESPONSE AND SEVERITY RUNBOOK
Document ID: ENG-IR-2026-11 | Effective Date: October 1, 2026 | Owner: Site Reliability Engineering

1. SEVERITY DEFINITIONS AND SLA TARGETS
- SEV-0 (Catastrophic): Complete multi-region outage or confirmed customer data breach. Acknowledge within 5 minutes; executive bridge opened immediately; external status page updated every 15 minutes.
- SEV-1 (Critical): Major customer-facing service degradation (>5% error rate or p99 latency >10s) in a primary region. Acknowledge within 15 minutes; status updates every 30 minutes.
- SEV-2 (High): Partial feature impairment with available workaround. Acknowledge within 1 hour; resolved within 1 business day.
- SEV-3 (Low): Minor non-urgent defect tracked in normal sprint backlog.

2. INCIDENT COMMAND STRUCTURE
Every SEV-0 and SEV-1 incident assigns three distinct roles:
- Incident Commander (IC): Coordinates mitigation, delegates tasks, never types production commands directly.
- Communications Lead: Manages stakeholder updates, customer support briefings, and status.contoso.com.
- Operations Lead: Executes rollback, traffic failover, or mitigation runbooks with a peer reviewer watching.

3. BLAMELESS POSTMORTEMS
A written blameless postmortem must be published within 3 business days of any SEV-0 or SEV-1 resolution. Postmortems document timeline, root cause (5 Whys), detection gaps, and P0/P1 corrective actions with named owners and due dates. Corrective actions take priority over new feature work in the following sprint.""",
    },
    {
        "filename": "08_learning_development_and_certification_policy.txt",
        "title": "Contoso Learning, Conference, and Professional Certification Policy",
        "department": "People & HR",
        "doc_type": "Policy",
        "content": """CONTOSO LEARNING, CONFERENCE, AND PROFESSIONAL CERTIFICATION POLICY
Document ID: HR-LD-2026-05 | Effective Date: July 1, 2026 | Owner: Talent Development

1. ANNUAL LEARNING AND WELLNESS BUDGET
Contoso invests heavily in continuous skill growth. Full-time employees receive a dedicated annual learning stipend covering technical books, online courses (Coursera, Pluralsight, O'Reilly), professional certifications (Azure Solutions Architect, AI Engineer, CKA, CISSP), and conference registration fees. Unused balances do not roll over across fiscal years.

2. CONFERENCE ATTENDANCE AND SPEAKING
Employees accepted as speakers at recognized industry conferences (Microsoft Ignite, Build, KubeCon, NeurIPS, Black Hat) receive full travel and lodging sponsorship outside their departmental learning budget, plus 2 paid preparation days. Attendees who are not speaking must share a 1-page key-takeaways brief in the internal Engineering or Product wiki within 10 business days of returning.

3. TUITION ASSISTANCE FOR DEGREE PROGRAMS
Employees with at least 12 months of tenure enrolled in accredited job-related Bachelor's or Master's programs may apply for up to USD $10,500 per calendar year in tuition reimbursement upon achieving a grade of B or higher. A 12-month post-reimbursement retention commitment applies to amounts exceeding USD $5,250.""",
    },
    {
        "filename": "09_data_governance_and_ai_search_architecture.txt",
        "title": "Contoso Enterprise RAG, Vector Indexing, and Foundry IQ Architecture Standard",
        "department": "Engineering",
        "doc_type": "Architecture Standard",
        "content": """CONTOSO ENTERPRISE RAG, VECTOR INDEXING, AND FOUNDRY IQ ARCHITECTURE STANDARD
Document ID: ENG-AI-2026-14 | Effective Date: November 1, 2026 | Owner: AI Platform Architecture

1. INDEX TOPOLOGY: ONE INDEX VS. SPECIALIZED KNOWLEDGE SOURCES
Contoso prohibits dumping heterogeneous corporate data into a single monolithic search index. Teams must partition content into clean, domain-scoped indexes or Knowledge Sources whenever documents differ in schema/metadata filters, chunking strategy, refresh cadence, or security model. Cross-domain retrieval is orchestrated via Foundry IQ Knowledge Bases, which perform LLM-driven query planning, parallel subquery fan-out, and semantic reranking.

2. VECTOR QUANTIZATION AND SEARCH ALGORITHM STANDARDS
All production vector indexes using 3072-dimension text-embedding-3-large embeddings must enable vector compression unless an explicit accuracy exception is approved:
- Standard analytical corpora: HNSW (m=4 to 8, efConstruction=400, efSearch=500) with Scalar Quantization (int8, ~4x memory reduction) and oversampling=2x with full-precision rescoring.
- Large-scale (>5M chunks) prose corpora: HNSW with Binary Quantization (1-bit, up to 96% / ~28x memory reduction) paired with oversampling=4x-10x and rescoring to preserve >95% Recall@10 against an exhaustiveKnn baseline.
- Small reference catalogs (<10,000 vectors) requiring 100% exact recall: exhaustiveKnn is permitted.

3. SECURITY TRIMMING FOR ENTERPRISE AGENTS
All Foundry Prompt Agents accessing SharePoint or restricted enterprise stores must enforce per-user query-time security trimming via delegated Entra ID tokens (x-ms-query-source-authorization). Remote SharePoint Knowledge Sources are preferred over scheduled ACL-sync indexers whenever near-real-time permission fidelity and Microsoft Purview sensitivity label enforcement are required.""",
    },
    {
        "filename": "10_performance_review_and_career_ladders.txt",
        "title": "Contoso Performance Review Cycle and Dual-Track Career Ladders",
        "department": "People & HR",
        "doc_type": "Guide",
        "content": """CONTOSO PERFORMANCE REVIEW CYCLE AND DUAL-TRACK CAREER LADDERS
Document ID: HR-PR-2026-06 | Effective Date: May 1, 2026 | Owner: People Operations

1. SEMI-ANNUAL REVIEW CADENCE
Contoso conducts two formal performance checkpoints each year:
- Mid-Year Growth Check-in (November): Developmental feedback, goal recalibration, and early promotion readiness signal. No compensation changes.
- Annual Impact & Merit Review (April-May): 360-degree peer feedback (3-5 peers), manager assessment, calibration across peer groups, merit increases, annual bonus multiplier, and RSU refreshers.

2. DUAL-TRACK CAREER PROGRESSION
Individual Contributors (IC) and People Managers (M) have parallel compensation and influence tracks:
- IC4 (Senior) <-> M1 (Engineering / Team Manager)
- IC5 (Staff) <-> M2 (Senior Manager)
- IC6 (Principal) <-> D1 (Director)
- IC7 (Distinguished / Partner) <-> VP (Vice President)
Promotion packets require demonstrated impact sustained over at least two consecutive quarters at the target level, backed by concrete artifacts (architecture specs, customer outcomes, mentorship impact).

3. PERFORMANCE IMPROVEMENT SUPPORT
Employees rated "Needs Improvement" receive a structured 60-day coaching plan with clear, measurable milestones and bi-weekly check-ins before any formal Performance Improvement Plan (PIP) is initiated.""",
    },
    {
        "filename": "11_code_of_conduct_and_insider_trading.txt",
        "title": "Contoso Code of Business Conduct, Conflicts of Interest, and Insider Trading",
        "department": "Legal",
        "doc_type": "Policy",
        "content": """CONTOSO CODE OF BUSINESS CONDUCT, CONFLICTS OF INTEREST, AND INSIDER TRADING
Document ID: LEG-CC-2026-01 | Effective Date: January 1, 2026 | Owner: Office of the General Counsel

1. INSIDER TRADING AND BLACKOUT WINDOWS
All employees are prohibited from buying or selling Contoso securities (or securities of any prospective M&A target, customer, or partner) while in possession of Material Non-Public Information (MNPI). Standard quarterly trading blackout windows open 14 calendar days prior to the end of each fiscal quarter and close 2 full trading days after public earnings release. Employees designated on a confidential M&A deal team are placed under an event-specific blackout until the transaction is publicly announced or terminated.

2. GIFTS, HOSPITALITY, AND ANTI-BRIBERY
Contoso strictly complies with the US FCPA, UK Bribery Act, and Australian anti-bribery statutes. Employees may not offer or accept gifts, meals, or entertainment valued above USD $150 per person per year from any vendor or customer without Legal pre-approval. Cash, gift cards, and facilitation payments to government officials are strictly forbidden in any amount.

3. CONFLICTS OF INTEREST AND OUTSIDE WORK
Outside board seats, advisory roles, or equity stakes exceeding 1% in any vendor, competitor, or AI partner must be disclosed annually via the Legal Ethics Portal. Open-source contributions unrelated to Contoso's core IP are welcome under the Open Source Contribution Guidelines.""",
    },
    {
        "filename": "12_office_operations_and_sustainability.txt",
        "title": "Contoso Workplace Operations, Visitor Access, and Carbon Neutrality Policy",
        "department": "Operations",
        "doc_type": "Policy",
        "content": """CONTOSO WORKPLACE OPERATIONS, VISITOR ACCESS, AND CARBON NEUTRALITY POLICY
Document ID: OPS-WS-2026-08 | Effective Date: August 15, 2026 | Owner: Global Workplace Services

1. OFFICE ACCESS AND VISITOR PROTOCOL
All Contoso hub offices operate 24/7 badge-controlled access for employees. External visitors must be pre-registered in Envoy at least 2 hours prior to arrival, sign a digital NDA at reception, wear a visible dated visitor badge, and remain escorted at all times inside secure engineering floors. Photography of whiteboards or monitors in restricted zones is prohibited.

2. CATERING AND COMMUTER BENEFITS
On core collaboration days (Tuesday-Thursday), hub offices provide subsidized barista coffee, healthy snacks, and catered team lunches. Employees commuting via public transit, cycling, or electric vehicle carpool receive a USD $120/month Green Commuter subsidy.

3. SUSTAINABILITY AND 2030 NET-ZERO COMMITMENT
Contoso has committed to Scope 1 and Scope 2 carbon neutrality by 2028 and full Scope 3 net-zero by 2030. All hub offices run on 100% renewable electricity certificates, and cloud engineering teams track per-region carbon intensity when selecting Azure deployment regions for batch training workloads.""",
    },
]


def write_policy_corpus() -> None:
    POLICIES_DIR.mkdir(parents=True, exist_ok=True)
    for doc in POLICY_DOCS:
        path = POLICIES_DIR / doc["filename"]
        path.write_text(doc["content"].strip() + "\n", encoding="utf-8")
    print(f"Wrote {len(POLICY_DOCS)} corporate policy documents to {POLICIES_DIR}")


def write_sharepoint_docx_files() -> None:
    SHAREPOINT_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Public / All-Staff SharePoint Document (BOTH User A and User B have access)
    public_doc = Document()
    public_doc.add_heading("Contoso 2027 Employee Benefits & Hybrid Work Guide", level=0)
    public_doc.add_paragraph(
        "Classification: General (All Contoso Employees) | Published: December 2026 | SharePoint Site: Contoso Intranet"
    )

    public_doc.add_heading("1. 2027 Wellness & Learning Stipend Upgrade", level=1)
    public_doc.add_paragraph(
        "Effective January 1, 2027, Contoso is expanding the unified Annual Wellness & Learning Stipend "
        "to USD $2,400 per full-time employee (up from $1,800 in 2026). Employees may allocate this budget "
        "across cloud & AI certifications, technical conferences, gym memberships, ergonomic accessories, "
        "or mental-health coaching."
    )

    public_doc.add_heading("2. Hybrid Collaboration Schedule", level=1)
    public_doc.add_paragraph(
        "Core in-office collaboration days remain Tuesday, Wednesday, and Thursday at all Contoso hub offices "
        "(Sydney, Seattle, London, Dublin). Monday and Friday are flexible focus days. Every full-time employee "
        "continues to receive 4 weeks (20 business days) of Work-From-Anywhere (WFA) per calendar year, plus "
        "a USD $120/month Green Commuter transit subsidy."
    )

    public_doc.add_heading("3. Expanded Parental & Recharge Leave", level=1)
    public_doc.add_paragraph(
        "Contoso continues to offer 20 weeks of 100% paid parental leave (26 weeks for birthing parents) and is "
        "introducing two company-wide 'Contoso Recharge Days' in 2027: Friday, March 19, 2027 and Friday, October 15, 2027."
    )

    public_path = SHAREPOINT_DIR / "Contoso_2027_Employee_Benefits_and_Hybrid_Work_Guide.docx"
    public_doc.save(public_path)

    # 2. Confidential / Restricted SharePoint Document (ONLY User A / Executive has access; User B denied)
    conf_doc = Document()
    conf_doc.add_heading("HIGHLY CONFIDENTIAL: Project Meridian M&A Brief & Executive Retention Plan", level=0)
    conf_doc.add_paragraph(
        "Classification: Highly Confidential (Board & Executive Deal Team ONLY — Do Not Distribute) | Date: December 2026"
    )

    conf_doc.add_heading("1. Project Meridian — Target Acquisition Summary", level=1)
    conf_doc.add_paragraph(
        "Project Meridian is Contoso's proposed strategic acquisition of Northstar Analytics Pty Ltd, "
        "an enterprise graph-intelligence and real-time telemetry startup headquartered in Melbourne. "
        "The Board-approved non-binding offer values Northstar Analytics at USD $420 million "
        "($310M cash + $110M Contoso equity), with a target definitive signing in March 2027 and regulatory "
        "close in Q2 2027 (targeted June 15, 2027)."
    )

    conf_doc.add_heading("2. Executive & Key-Talent Retention Pool", level=1)
    conf_doc.add_paragraph(
        "To ensure integration continuity across Project Meridian, the Compensation Committee has authorized "
        "a confidential USD $18.5 million Executive & Principal Retention Pool covering 14 named Contoso VPs "
        "and 9 Northstar founding engineers. Retention awards vest 50% at 12 months post-close and 50% at "
        "24 months post-close, contingent on hitting the $85M combined ARR integration milestone."
    )

    conf_doc.add_heading("3. Planned Synergy & Workforce Realignment", level=1)
    conf_doc.add_paragraph(
        "Post-close integration projects USD $28 million in annual run-rate cloud infrastructure and overlapping "
        "G&A synergies by FY2028. An event-specific insider trading blackout is in effect for all Project Meridian "
        "deal-team members until public announcement."
    )

    conf_path = SHAREPOINT_DIR / "CONFIDENTIAL_Project_Meridian_MA_and_Executive_Retention_Plan.docx"
    conf_doc.save(conf_path)

    print(f"Wrote 2 SharePoint .docx files to {SHAREPOINT_DIR}:")
    print(f"  - {public_path.name} (All-Staff / Both Users)")
    print(f"  - {conf_path.name} (Restricted / User A Only)")


if __name__ == "__main__":
    write_policy_corpus()
    write_sharepoint_docx_files()
