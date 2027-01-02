export interface SiteLink {label:string;path:string}
export interface FeatureCard {icon:string;title:string;description:string;link?:SiteLink}
export interface ContentPage {eyebrow:string;title:string;intro:string;sections:FeatureCard[];callout:string;cta:SiteLink}
export interface HelpArticle {category:string;question:string;answer:string;link?:SiteLink}
export interface NewsArticle {slug:string;category:string;title:string;summary:string;body:string[];icon:string}

export const NAV:SiteLink[]=[
  {label:'Home',path:'/'},{label:'About',path:'/about'},{label:'Services',path:'/services'},
  {label:'For me',path:'/for-me'},{label:'For my business',path:'/for-my-business'},
  {label:'Newsroom',path:'/newsroom'},{label:'Help centre',path:'/help-centre'},
];

export const SERVICES:FeatureCard[]=[
  {icon:'receipt_long',title:'Transaction lifecycle',description:'Explore how sample payment records progress through pending, successful and failed states.',link:{label:'Explore the sandbox',path:'/how-to-use'}},
  {icon:'dashboard',title:'Workspace dashboard',description:'Review sandbox activity, status summaries and detailed transaction history.',link:{label:'For my business',path:'/for-my-business'}},
  {icon:'admin_panel_settings',title:'Team and access',description:'Understand workspace permissions, user management, restricted access and audit records.',link:{label:'Learn about access',path:'/security'}},
  {icon:'webhook',title:'Developer tools',description:'Explore the concepts behind APIs, test credentials and delivery events in a mock environment.',link:{label:'Developer resources',path:'/developers'}},
  {icon:'notifications',title:'Activity and transparency',description:'See how notifications, event history and audit logs help explain system activity.',link:{label:'Explore features',path:'/services'}},
  {icon:'devices',title:'Account security',description:'Learn how email verification, password changes and session management are represented.',link:{label:'Security overview',path:'/security'}},
];

export const CONTENT:Record<string,ContentPage>={
  about:{eyebrow:'About PayRail',title:'Making payment technology easier to understand.',intro:'PayRail is an independent software engineering sandbox built to demonstrate how a modern payment system and merchant workspace can fit together. It is not a bank, payment processor or financial service.',sections:[
    {icon:'lightbulb',title:'Built for learning',description:'Explore the full lifecycle of simulated records, from creation to status changes and activity history.'},
    {icon:'code',title:'Designed as a technical showcase',description:'A Spring Boot API and Angular interface illustrate architecture, validation, authorization and responsive product design.'},
    {icon:'verified_user',title:'Clear boundaries',description:'No real money, bank accounts or card details are part of the demonstration.'}
  ],callout:'Explore PayRail through the interactive walkthrough, then read about the workspace and its features.',cta:{label:'How to use PayRail',path:'/how-to-use'}},
  services:{eyebrow:'Services and features',title:'One sandbox. A complete view of payment technology.',intro:'Discover the product capabilities demonstrated by PayRail. All activity is simulated; these are educational software features, not live financial services.',sections:SERVICES,callout:'Choose any feature to learn more, or explore the guided sample.',cta:{label:'Start the walkthrough',path:'/how-to-use'}},
  'for-me':{eyebrow:'For me',title:'Understand what happens behind a payment.',intro:'You don’t need a real card, a bank account or financial details to explore PayRail. Follow a sample record and learn what each status represents.',sections:[
    {icon:'timeline',title:'Follow a sample transaction',description:'See the difference between a pending, successful and failed simulated record.'},
    {icon:'fact_check',title:'Understand the result',description:'Read a sample status and its explanation, including why failures need clear feedback.'},
    {icon:'help_outline',title:'Find answers quickly',description:'Use the help centre to learn about common concepts and navigation.',link:{label:'Visit help centre',path:'/help-centre'}}
  ],callout:'The sample walkthrough is available without creating an account and does not send anything to the payment API.',cta:{label:'Try a sample scenario',path:'/how-to-use'}},
  'for-my-business':{eyebrow:'For my business',title:'Explore a merchant workspace, without real transactions.',intro:'Discover how a sample business dashboard organizes simulated payment records, team permissions and operational events. PayRail is a portfolio sandbox, not a live payment acceptance service.',sections:[
    {icon:'dashboard',title:'Understand workspace activity',description:'See how dashboards present example totals and recent records.'},
    {icon:'groups',title:'Team visibility',description:'Explore the concepts of workspace roles, user permissions and restricted areas.'},
    {icon:'notifications',title:'Events and notifications',description:'Learn how event history and notifications keep a simulated workspace informed.'},
    {icon:'fact_check',title:'Account audit history',description:'Review how audit records can represent administrative actions in a demo.'}
  ],callout:'Already have an authorized sandbox workspace? The existing merchant portal remains available from the website header.',cta:{label:'Explore the sample workspace',path:'/how-to-use'}},
  developers:{eyebrow:'Developer resources',title:'Understand the pieces behind the interface.',intro:'PayRail demonstrates a layered Angular and Spring Boot application with PostgreSQL, REST resources, state transitions and automated checks. The project is an educational test environment.',sections:[
    {icon:'architecture',title:'Architecture',description:'The public site, merchant UI, API and data layer are separated so responsibilities remain clear.'},
    {icon:'rule',title:'Validation and permissions',description:'Backend checks control access to workspace resources; the interface reflects those rules.'},
    {icon:'event_available',title:'Event lifecycle',description:'Learn the meaning of event history, retries and delivery status through simulated examples.'},
    {icon:'bug_report',title:'Testing',description:'Automated backend and frontend checks exercise representative sandbox scenarios.'}
  ],callout:'This site does not provide live provider credentials, bank integration or real payment acceptance.',cta:{label:'View the getting-started guide',path:'/how-to-use'}},
  security:{eyebrow:'Security overview',title:'Understand access, identity and accountability.',intro:'The demo illustrates account security and workspace authorization. It does not claim regulatory certification, live financial-grade security or guarantees.',sections:[
    {icon:'mail',title:'Email verification',description:'Account verification is separate from the password chosen at registration in the sandbox.'},
    {icon:'lock',title:'Password and session management',description:'The merchant portal includes password changes and session visibility for the account.'},
    {icon:'admin_panel_settings',title:'Permission checks',description:'Workspace routes and records use API-side authorization; system roles are protected.'},
    {icon:'history',title:'Audit and activity',description:'Administrative events can be reviewed through activity history in the demonstration.'}
  ],callout:'Never enter real card numbers, bank credentials or other financial information into PayRail.',cta:{label:'Read the help centre',path:'/help-centre'}},
  privacy:{eyebrow:'Demo privacy',title:'Keep your demonstration data separate.',intro:'The public pages require no sign-in and the sample walkthrough uses local, fictional data. This page describes the demo’s data boundaries; it is not a formal legal privacy policy.',sections:[
    {icon:'visibility',title:'Public website',description:'The public site provides information and local interactions. It does not contain contact, banking or payment forms.'},
    {icon:'person',title:'Existing sandbox accounts',description:'The separate merchant portal has its own account and workspace controls. Do not share credentials or sensitive personal information.'},
    {icon:'science',title:'Fictional data only',description:'Use synthetic examples when demonstrating or testing the project.'}
  ],callout:'No real financial transactions are supported by this showcase.',cta:{label:'Return to help centre',path:'/help-centre'}},
  'sandbox-usage':{eyebrow:'Sandbox usage',title:'A safe space to explore the software.',intro:'PayRail is provided as a technical portfolio and learning environment. The public walkthrough is designed for sample data and sends no transaction requests.',sections:[
    {icon:'check_circle',title:'Use fictional examples',description:'Review sample transactions and learn what the status labels mean.'},
    {icon:'do_not_disturb_on',title:'No real funds',description:'Do not submit real payment details, bank credentials, identity documents or sensitive customer information.'},
    {icon:'school',title:'Learn and evaluate',description:'Use the project to discuss software architecture, interface design, testing and authorization.'}
  ],callout:'The educational demo is not intended for commercial payment processing.',cta:{label:'Explore the walkthrough',path:'/how-to-use'}},
};

export const HELP:HelpArticle[]=[
  {category:'Getting started',question:'What is PayRail?',answer:'PayRail is a payment-system software demonstration. It illustrates a merchant dashboard and simulated transaction lifecycle, not a real financial service.',link:{label:'Read about PayRail',path:'/about'}},
  {category:'Getting started',question:'Can I explore without an account?',answer:'Yes. The public website and its sample walkthrough are accessible without a portal account and use fictional data only.',link:{label:'Open the walkthrough',path:'/how-to-use'}},
  {category:'Getting started',question:'Where is the merchant portal?',answer:'The Merchant portal button in the header links to the existing sandbox sign-in screen. The public home page is separate from the authenticated workspace.',link:{label:'Sandbox portal',path:'/login'}},
  {category:'Transactions',question:'What does Pending mean?',answer:'Pending means the sample record has not reached a final result in the demonstrated lifecycle.'},
  {category:'Transactions',question:'What is the difference between Successful and Failed?',answer:'Successful represents a completed simulated outcome; Failed represents an unsuccessful simulated outcome. Neither means real funds were transferred.'},
  {category:'Transactions',question:'Does PayRail move real money?',answer:'No. PayRail is a sandbox showcase. Do not enter real card details, bank information or financial credentials.'},
  {category:'Account and security',question:'Why is email verification separate from the password?',answer:'The sandbox distinguishes confirming an account email from setting or changing a password. The verification flow preserves the chosen password.'},
  {category:'Account and security',question:'Why can I not open some dashboard pages?',answer:'Certain workspace screens require permissions. If access is restricted, the existing role may not allow that feature.',link:{label:'Security overview',path:'/security'}},
  {category:'Account and security',question:'How can I troubleshoot a sandbox issue?',answer:'Note the screen, what you expected, the error message and whether the issue is reproducible. Remove credentials, tokens, emails and other sensitive information from screenshots.'},
  {category:'Developers',question:'What technology is demonstrated?',answer:'Angular, Java Spring Boot, PostgreSQL and a CI workflow with automated API and browser tests.',link:{label:'Developer resources',path:'/developers'}},
  {category:'Developers',question:'Are the walkthrough figures live?',answer:'No. The figures and records are explicitly fictional examples presented only to explain the interface.'}
];

export const NEWS:NewsArticle[]=[
  {slug:'merchant-workspace',category:'Product update',title:'A redesigned merchant workspace',summary:'A clearer overview, account pages and responsive navigation for the PayRail sandbox.',icon:'dashboard',body:['The merchant workspace now brings together sample payment activity, workspace users, notifications, audit history and account settings.','The dashboard includes accessible navigation, status indicators and light and dark themes. Frontend and backend automated checks cover representative sandbox flows.','This release is part of the PayRail software showcase. All transaction activity is simulated.']},
  {slug:'email-verification',category:'Account update',title:'A simpler email verification flow',summary:'Registration email verification is now distinct from password activation.',icon:'mark_email_read',body:['The registration flow separates email verification from changing a password. A verified sandbox account can retain its original registration password.','Legacy activation and password-recovery flows are preserved. Automated integration tests check verification, login and token replay behaviour.']},
  {slug:'sandbox-testing',category:'Engineering',title:'Building confidence through automated tests',summary:'An overview of the checks behind dashboard navigation, permissions and responsive layouts.',icon:'science',body:['PayRail uses backend integration tests and frontend unit tests to verify important software behaviour.','Desktop and mobile Chromium checks use synthetic API responses to exercise the user interface without real accounts or transactions.','The goal is a transparent technical showcase: useful examples, clear limitations and reproducible software behaviour.']}
];
