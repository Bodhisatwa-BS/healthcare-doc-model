# Single entry point for every routine task. Agents and humans use the same targets.
.DEFAULT_GOAL := help
UV ?= uv

.PHONY: help install install-all hooks fmt lint type test test-all check data-check ui ui-install ui-check clean

help: ## Show this help
	@awk 'BEGIN {FS = ":.*##"} /^[a-zA-Z_-]+:.*##/ {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Create .venv with core + dev dependencies
	$(UV) sync

install-all: ## Also install the data and gateway extras
	$(UV) sync --extra data --extra gateway

hooks: ## Install the git pre-commit hooks
	$(UV) run pre-commit install

fmt: ## Auto-format and auto-fix lint issues
	$(UV) run ruff format .
	$(UV) run ruff check --fix .

lint: ## Lint and check formatting (no changes)
	$(UV) run ruff check .
	$(UV) run ruff format --check .

type: ## Static type check (mypy --strict)
	$(UV) run mypy

test: ## Fast tests: no GPU, no network, no slow
	$(UV) run pytest -m "not gpu and not slow and not network"

test-all: ## Every test except GPU-only ones
	$(UV) run pytest -m "not gpu" --cov --cov-report=term-missing

data-check: ## Data acceptance tests (licences, determinism, split hygiene)
	$(UV) run pytest -m data

check: lint type test ## The gate: run before every commit and PR

ui-install: ## Install the demo UI's npm packages
	npm --prefix ui install

ui: ## Run the demo UI (dummy mode) on http://localhost:4610
	npm --prefix ui run dev

ui-check: ## Type-check, lint and build the demo UI
	npm --prefix ui run typecheck
	npm --prefix ui run lint
	npm --prefix ui run build

clean: ## Remove caches and build output
	rm -rf .pytest_cache .mypy_cache .ruff_cache .coverage htmlcov build dist
	find . -name __pycache__ -type d -prune -exec rm -rf {} +
