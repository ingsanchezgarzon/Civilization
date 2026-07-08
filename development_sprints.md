# Development Sprints: Supply Chain Evolution Game

## Sprint 1: The Conway Foundation (Core Engine & Telemetry)
**Goal:** Build the basic grid, simple node interaction, and the silent telemetry engine.
* **Player Experience:** A minimalist grid. The player can place a Mine, a Blacksmith, and a Market. They connect them. Goods flow. They make gold.
* **Thesis Requirement:** Implement the `TelemetryLogger`. Every tick, it must record the exact state of `cash`, `inventory`, `forecast`, `pipeline`, and `backlog` for every single node.
* **Fun Factor:** "Number go up" satisfaction. Seeing goods physically move across the grid.

## Sprint 2: The Bullwhip Effect (Demand & Complexity)
**Goal:** Introduce multi-tier networks and variable demand to trigger human error.
* **Player Experience:** The Market demand is no longer static. It fluctuates based on "seasons" or "trends". The player must guess (forecast) how much to produce. 
* **Thesis Requirement:** Capture the discrepancy between `forecast` and `actual_demand`. This is the core data for predicting the Bullwhip Effect in our Bayesian Network.
* **Fun Factor:** The challenge of balancing overstock (costs money) vs. stockouts (lose reputation/gold).

## Sprint 3: The Black Swan Eras (Stress Testing Resilience)
**Goal:** Introduce eras and external shocks to measure IB2M resilience invariants.
* **Player Experience:** The player progresses from Antique to Medieval. Suddenly, a "Bandit Blockade" cuts off their main iron supplier. They must rapidly reroute or build buffer stock.
* **Thesis Requirement:** Tag telemetry logs with `event_shock=True`. We need to see how human players recover (the "pivot time") and how their cash/inventory traces look during a crisis.
* **Fun Factor:** Crisis management. Gives the player a sense of achievement when they survive a disaster.

## Sprint 4: The Agentic Automation (Delegation Testing)
**Goal:** Allow players to "hire" AI to run parts of their supply chain.
* **Player Experience:** As the network gets too big to manage manually (Industrial Era), players can unlock "Managers" (basic algorithms) and "Executives" (LLM-based agents) to automate purchasing and routing.
* **Thesis Requirement:** We log when a human delegates a task vs. takes manual control. This feeds the "Agentic PM Native" workstream of the thesis, testing if human+AI outperforms pure human play.
* **Fun Factor:** Designing a massive, automated machine that runs itself (Factorio appeal).