# Behavioral model

Each day, citizens choose an activity based on their food, health, fatigue, household, skills, available work, and local resources. Traits and seeded variation influence which plausible activity wins. A citizen might keep a job while taking a day off to rest or feed the household. The People inspector shows the simulated reason behind their most recent activity.

## From camp to market

- Two adults start with zero cash, belongings, and structures. Harvesting reduces tile stock. Open land and woodland replenish over time, while quarried stone is finite. Settlers must collect materials before building shelter or crafting a tool.
- Residents share food with dependents and sometimes with neighbors. They hold food and cash reserves before discretionary spending. Risk tolerance and household size affect how much each citizen tries to keep. Food spoils when stores build up. The savings behavior draws on the general idea of a buffer for unexpected expenses. [Federal Reserve household savings survey](https://www.federalreserve.gov/publications/2026-economic-well-being-of-us-households-in-2025-savings-investments.htm)
- Social contact builds familiarity. Available adults can form households, and established households can have children when food and shelter permit. The model includes time before a birth, spacing between births, and shared housing. Potential partners with a parent or grandparent in common are excluded. New residents can arrive after a settlement supports a population and a food surplus. Established households can later set up new camps.
- A community opens a money market after it has six residents, including at least four adults, and a food surplus. Prices respond to local inventory. Cash payments track wages, purchases, taxes, relief, and inheritance in integer cents. Companies limit production when goods go unsold and close after persistent payroll trouble.
- Citizens look for work periodically. They weigh wages against food prices, distance, prior experience, and the cost of leaving a familiar employer. Work offers, work shifts, and wage payments are separate events. [Hall and Mueller, Wage Dispersion and Search Behavior](https://www.nber.org/papers/w21764)

## Scope

The Big Five traits are continuous variables. In-game cognitive scores influence learning and production slightly, while skill grows through practice. Demographic groups share the same trait and skill generation rules. The behavioral coefficients and milestones are gameplay assumptions. The model has four goods, local markets, and simplified work, housing, and family formation.
