## Backtesting

Backtesting simulates a trading strategy using historical data. Generate each signal with information available at that time, simulate execution with costs, and evaluate on unseen periods. Historical performance cannot guarantee future returns.

## Look-ahead bias

Look-ahead bias occurs when a historical simulation uses future information. For example, using the final closing price to choose a trade executed before that close leaks information. Delay execution until the signal is actually available.

## Overfitting

Overfitting occurs when a strategy learns noise specific to the training sample. Trying hundreds of parameters and reporting only the best backtest invites this problem. Reserve an untouched evaluation period.
