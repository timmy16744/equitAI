"""LangGraph workflow orchestration for the multi-agent system."""
from datetime import datetime
from typing import TypedDict, Annotated, Optional, Literal
import operator

from langgraph.graph import StateGraph, END
import structlog

from backend.agents.base_agent import AgentResult
from backend.utils.schemas import AgentOutput

logger = structlog.get_logger()


class WorkflowState(TypedDict):
    """State maintained throughout the workflow."""
    # Agent outputs collected during execution
    agent_outputs: Annotated[dict[str, AgentResult], operator.or_]

    # Current step in the workflow
    current_step: str

    # Whether the workflow has been vetoed by risk management
    vetoed: bool
    veto_reason: Optional[str]

    # Final aggregated output
    aggregated_insight: Optional[dict]

    # Workflow metadata
    started_at: str
    completed_at: Optional[str]
    errors: list[str]


def create_initial_state() -> WorkflowState:
    """Create initial workflow state."""
    return {
        "agent_outputs": {},
        "current_step": "start",
        "vetoed": False,
        "veto_reason": None,
        "aggregated_insight": None,
        "started_at": datetime.utcnow().isoformat(),
        "completed_at": None,
        "errors": [],
    }


class EquitiesWorkflow:
    """
    LangGraph-based workflow orchestrator for the equities analysis system.

    The workflow runs agents in a defined order:
    1. Data gathering agents (macro, geopolitical, commodities) - parallel
    2. Analysis agents (sentiment, fundamentals, technical) - parallel
    3. Risk management (has veto power)
    4. Aggregation engine (synthesizes all outputs)
    """

    def __init__(self, db, redis_client=None) -> None:
        self.db = db
        self.redis = redis_client
        self._workflow = None
        self._logger = logger.bind(component="workflow")

    def _build_graph(self) -> StateGraph:
        """Build the LangGraph workflow."""
        graph = StateGraph(WorkflowState)

        # Add nodes for each step
        graph.add_node("run_macro_agent", self._run_macro_agent)
        graph.add_node("run_analysis_agents", self._run_analysis_agents)
        graph.add_node("run_risk_agent", self._run_risk_agent)
        graph.add_node("run_aggregation", self._run_aggregation)
        graph.add_node("finalize", self._finalize)

        # Define edges
        graph.set_entry_point("run_macro_agent")
        graph.add_edge("run_macro_agent", "run_analysis_agents")
        graph.add_edge("run_analysis_agents", "run_risk_agent")

        # Conditional edge based on risk veto
        graph.add_conditional_edges(
            "run_risk_agent",
            self._should_continue_after_risk,
            {
                "continue": "run_aggregation",
                "vetoed": "finalize",
            }
        )

        graph.add_edge("run_aggregation", "finalize")
        graph.add_edge("finalize", END)

        return graph

    async def _run_macro_agent(self, state: WorkflowState) -> dict:
        """Run the macro economics agent."""
        self._logger.info("Running macro economics agent")
        state["current_step"] = "macro_agent"

        try:
            from backend.agents.macro_agent import MacroEconomicsAgent

            agent = MacroEconomicsAgent(db=self.db, redis_client=self.redis)
            result = await agent.run()

            return {
                "agent_outputs": {"macro_economics": result},
                "current_step": "macro_complete",
            }
        except Exception as e:
            self._logger.error("Macro agent failed", error=str(e))
            return {
                "errors": [f"Macro agent error: {str(e)}"],
                "current_step": "macro_failed",
            }

    async def _run_analysis_agents(self, state: WorkflowState) -> dict:
        """Run analysis agents (placeholder for now)."""
        self._logger.info("Running analysis agents")
        state["current_step"] = "analysis_agents"

        # TODO: Run geopolitical, commodities, sentiment, fundamentals, technical agents
        # For now, return empty results
        return {
            "current_step": "analysis_complete",
        }

    async def _run_risk_agent(self, state: WorkflowState) -> dict:
        """Run the risk management agent."""
        self._logger.info("Running risk management agent")
        state["current_step"] = "risk_agent"

        # TODO: Implement risk agent
        # For now, approve all
        return {
            "vetoed": False,
            "veto_reason": None,
            "current_step": "risk_complete",
        }

    def _should_continue_after_risk(self, state: WorkflowState) -> Literal["continue", "vetoed"]:
        """Determine if workflow should continue after risk check."""
        if state.get("vetoed", False):
            return "vetoed"
        return "continue"

    async def _run_aggregation(self, state: WorkflowState) -> dict:
        """Run the aggregation engine."""
        self._logger.info("Running aggregation engine")
        state["current_step"] = "aggregation"

        # TODO: Implement aggregation
        # For now, just pass through the macro output
        macro_result = state.get("agent_outputs", {}).get("macro_economics")
        if macro_result and macro_result.success:
            return {
                "aggregated_insight": {
                    "outlook": macro_result.output.forecast.outlook.value,
                    "confidence": macro_result.output.forecast.confidence,
                    "source": "macro_only",  # Temporary
                },
                "current_step": "aggregation_complete",
            }
        return {"current_step": "aggregation_complete"}

    async def _finalize(self, state: WorkflowState) -> dict:
        """Finalize the workflow."""
        self._logger.info("Finalizing workflow")
        return {
            "completed_at": datetime.utcnow().isoformat(),
            "current_step": "completed",
        }

    def compile(self) -> StateGraph:
        """Compile the workflow graph."""
        if self._workflow is None:
            graph = self._build_graph()
            self._workflow = graph.compile()
        return self._workflow

    async def run(self, initial_state: Optional[WorkflowState] = None) -> WorkflowState:
        """Execute the workflow."""
        self._logger.info("Starting workflow execution")

        state = initial_state or create_initial_state()
        workflow = self.compile()

        # Execute the workflow
        final_state = await workflow.ainvoke(state)

        self._logger.info(
            "Workflow completed",
            vetoed=final_state.get("vetoed"),
            has_insight=final_state.get("aggregated_insight") is not None,
        )

        return final_state

    def get_mermaid_diagram(self) -> str:
        """Generate Mermaid diagram of the workflow."""
        return """
graph TD
    A[Start] --> B[Macro Agent]
    B --> C[Analysis Agents]
    C --> D[Risk Agent]
    D --> E{Vetoed?}
    E -->|No| F[Aggregation]
    E -->|Yes| G[Finalize - Vetoed]
    F --> H[Finalize]
    G --> I[End]
    H --> I
"""


async def run_workflow(
    db,
    redis_client=None,
    agent: Optional[str] = None,
) -> WorkflowState:
    """
    Run the equities analysis workflow.

    Args:
        db: Database session
        redis_client: Optional Redis client
        agent: Optional specific agent to run (runs full workflow if None)

    Returns:
        Final workflow state
    """
    workflow = EquitiesWorkflow(db=db, redis_client=redis_client)

    if agent == "macro":
        # Run only macro agent
        state = create_initial_state()
        return await workflow._run_macro_agent(state)

    # Run full workflow
    return await workflow.run()


# CLI interface
if __name__ == "__main__":
    import asyncio
    import argparse

    async def main():
        parser = argparse.ArgumentParser(description="Run Equities Workflow")
        parser.add_argument("--agent", type=str, help="Run specific agent only")
        parser.add_argument("--diagram", action="store_true", help="Print workflow diagram")
        args = parser.parse_args()

        if args.diagram:
            workflow = EquitiesWorkflow(db=None)
            print(workflow.get_mermaid_diagram())
            return

        from backend.database import AsyncSessionLocal

        async with AsyncSessionLocal() as db:
            state = await run_workflow(db=db, agent=args.agent)
            print(f"\nWorkflow completed:")
            print(f"  Step: {state.get('current_step')}")
            print(f"  Vetoed: {state.get('vetoed')}")
            print(f"  Insight: {state.get('aggregated_insight')}")
            if state.get("errors"):
                print(f"  Errors: {state.get('errors')}")

    asyncio.run(main())
