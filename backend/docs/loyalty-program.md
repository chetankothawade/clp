# Loyalty Program

## Overview

The loyalty program enables retail customers to earn, track, and redeem loyalty points.

## User Story

As a retail customer, I want to earn and track loyalty points so that I can redeem rewards.

## Functional Requirements

- Display a loyalty points summary on the landing page.
- Support basic point earning through purchases.
- Provide a manual points-entry form until purchase integration is available.
- Provide a static reward summary based on item classifications and redemption history.
- Allow customers to register and log in.

## Technology Stack

| Area | Technology |
| --- | --- |
| Backend | Node.js 18+, Express.js, Mocha/Chai, Sequelize |
| Frontend | React |
| Database | PostgreSQL |

## Technical Requirements

| Area | Expectation |
| --- | --- |
| Architecture | Independent, loosely coupled microservices with synchronous REST APIs and asynchronous messaging where needed. |
| Logging | Structured logging with appropriate levels such as `INFO`, `DEBUG`, and `ERROR`. |
| Performance | Database optimization through indexing and query optimization, plus basic load testing. |
| Validation | Strong client-side and server-side validation, input sanitization, and protection against common vulnerabilities. |
| Exception handling | Graceful error handling with specific and global handlers and standardized error responses. |
| Testing | Unit tests with high code coverage and mocking frameworks. |
| Security | Authentication, for example JWT, and role-based access control. |
| Code quality | Coding standards, best practices, design patterns, and static code analysis, for example SonarQube. |
| Configuration | Use property files, JSON configuration, database configuration, and environment configuration as appropriate. Sensitive data must be encrypted. |

## Current Repository Assessment

The following assessment reflects the repository at the time it was recorded.

| Area | Status | Evidence |
| --- | --- | --- |
| User authentication and account lifecycle | Satisfied | Register, login, forgot/reset password, and logout flows are implemented in the authentication controllers and services. |
| Purchase-based points earning | Satisfied | Purchase creation and points calculation are implemented in the purchase controllers and services. |
| Reward catalog and redemption | Satisfied | Rewards and redemptions include availability, stock, and point-balance checks. |
| Customer loyalty overview | Satisfied | A dashboard summary endpoint is implemented. |
| Security, validation, and logging | Satisfied | Centralized validation, role authorization, request logging, error handling, and rate limiting are present. |
| UI/front-end experience | Not evidenced | No visible customer-facing UI or screen implementation is present in this repository. |
| Microservices architecture | Not implemented | The application is a monolithic Express backend rather than a microservices design. |
| Advanced operational quality tooling | Partial | ESLint and Jest are configured, but an explicit SonarQube/static-analysis pipeline and load-testing pipeline are not evidenced. |

### Recorded Test Result

The repository documentation previously recorded:

- 19 of 19 test suites passing.
- 54 of 54 tests passing.

## Summary

The backend API and core business logic for the loyalty program are implemented and working. Remaining work is concentrated in customer-facing UI delivery, deployment and operations, and architectural maturity rather than the core loyalty functionality.
