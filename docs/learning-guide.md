# PlantPulse developer walkthrough

## Pehle flow samjho

Browser mein `/demo` kholo. React `GET /api/v1/overview` call karta hai. Express cookie check karta hai. Bina cookie visitor ko shared plant milta hai. **Start sandbox** par backend ek private copy banata hai. Agli request mein browser session cookie khud bhejta hai.

| Tool | Kahan aur kyun | Iske bina kya handle karna padta |
| --- | --- | --- |
| React Router aur lazy imports | `client/src/App.jsx` mein alag feature screens | Saare modules aur chart code pehle hi load ho sakte the. |
| TanStack Query | `client/src/api.js` mein reads aur `MainLayout.jsx` mein refresh | Loading state, repeated requests, cancellation aur cache manually manage karna padta. |
| Socket.IO | `server/src/realtime.js` mein authorized workspace ke liye scan notification | Har browser ko timer par backend poll karna padta. Is build mein simulation bhi connected viewers par chalti hai. |
| Express aur Zod | `server/src/routes` mein input aur permissions | Invalid data ko har handler mein alag check karna padta. Sirf UI par button hide karna enough nahi hai. |
| Prisma aur PostgreSQL | `server/prisma` aur `server/src/services` mein relations aur transactions | Linked rows ka rollback aur concurrent writes ka order khud maintain karna padta. |
| Recharts | Overview par engineering values ka trend | Time scale, tooltip, gaps aur resizing manually draw karne padte. |
| Vitest, Supertest, Playwright | Logic, HTTP contract aur real browser flow | Har release ke baad permissions, alarms aur forms manually repeat karne padte. |

## Exercise 1 · AI ko trace karo

1. Instruments mein FT-101 select karo. Iski range 0–200 m³/h hai.
2. I/O management mein PLC-101 kholo. AI-003 ka raw current aur engineering value compare karo.
3. Formula hai `value = (mA − 4) × 200 / 16`. Agar reading 12 mA hai, value 100 m³/h hogi. Agar signal BAD hai, operator ko usable process value nahi dikhayenge.
4. `server/src/services/simulation.js` ka `sample()` dekho. Model engineering value simulate karke uska corresponding raw signal calculate karta hai.

## Exercise 2 · Command aur feedback ka difference

1. Sandbox mein PLC-101 ka DO command 0 karo. P-101 ka DI feedback check karo.
2. DO requested command hai. DI simulated equipment ki running state batata hai. Dono ka purpose alag hai.
3. Low intake scenario mein start command bhejo. API 409 return karegi. Normal operation select karke pump dobara start karo.
4. `server/src/routes/plant.routes.js` mein channel validation aur `server/src/services/equipment.service.js` mein equipment edits dekho. Trip dono paths par check hota hai.

## Exercise 3 · Alarm delay aur deadband

Filter blockage run karo. PT-102 pe high threshold 8 bar hai aur deadband 0.2 bar hai. Reading 8 bar par configured delay tak rahe toh alarm active hota hai. Acknowledge karne par event ka state change hota hai. Reading 7.8 bar se neeche aane par alarm clear hota hai. `alarmCondition()` aur `evaluateRules()` ko saath padhna useful hai.

## Exercise 4 · Permissions verify karo

Team access mein maintenance pass banao. Private browser window mein demo kholkar **Join sandbox** se code enter karo. New work order available hoga aur Simulation ka Pause disabled hoga. Owner window se pass revoke karke guest window check karo. Permission ka final decision server leta hai. Is behaviour ka automated test `client/e2e/plant.spec.js` mein hai.

Har exercise ke baad Reports mein activity dekho. Sandbox exit se pehle CSV save kar lo. Account sirf preferred trend save karta hai. Sandbox ke records temporary hain.
