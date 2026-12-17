## Python returns with pandas

For a pandas Series of positive prices ordered by date, prices.pct_change(fill_method=None) computes fractional returns. A move from 100 to 105 gives 0.05. Multiply by 100 to display 5%. The first observation has no previous price.

## Rolling volatility in Python

For daily returns in a pandas Series named returns, use returns.rolling(20).std() to calculate a trailing 20-observation sample standard deviation. The first 19 entries lack a full window. The result is daily volatility estimated over that window.
