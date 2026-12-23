# Is Bitcoin Truly "Digital Gold"? - Northbridge University Endowment
# CDAR 2026 Capstone | Esther Heng, Sheena Poh & Vincent Su
# Prof. Sungjong Roh | Script for Proposal v2.0
#
# Changes after Sheena's review (Dec 2026):
#   Q2  Live window stops at 30 Nov 2026, so December isn't labelled as November
#   Q3  Simulation horizon is 61 trading days to the 29 Jan 2027 meeting (not 63)
#   Q4  Adjusted closes and ^SP500TR, so dividends are included
#   Q6  BTC-USD up to and including 11 Jan 2024, IBIT after, so no splice day is missing
#   Q7  BTC-USD closes at midnight UTC, not 4pm New York, so Check 1 is re-run weekly (3.4)
#   Q8  Fixed the if/else comment wording
#
# The first time a function appears, the comment above it says what it does.
#
# Terms used in the comments:
#   asset          one of the 9 data series: Bitcoin, IBIT, gold, S&P 500, Nasdaq, bonds,
#                  VIX, US dollar and oil
#   ticker         the Yahoo Finance code for an asset, e.g. GLD for gold
#   stocks         the S&P 500 (total return, dividends included)
#   return         an asset's daily change (log return), e.g. r_btc = Bitcoin's daily return
#   fund           Northbridge University Endowment's investments
#   portfolio      the fund's mix of assets: 60% stocks, 28% bonds, 12% gold and Bitcoin
#   choice         one of the three portfolios being compared: SELL, HOLD or BUY
#   training data  2018-22; test data = 2023 to Oct 2026; live check = November 2026
#   crash day      an S&P 500 day in the worst 5% of the training data
#   drawdown       the fall from the fund's previous peak; worst drawdown = the largest fall
#   0% benchmark   always predicting a 0% return; every forecast model must beat it


# Block 0: Settings ---------------------------------------------------------------
# Client, date splits, portfolio weights, pass/fail rules and simulation settings.

# p_load() installs any package that is missing, then loads them all
pacman::p_load(
  tidyverse, lubridate, quantmod,                  # data
  tidymodels, timetk, modeltime, forecast, glmnet, # forecasting
  slider, boot, sandwich, lmtest, urca,            # statistical tests
  scales, ggrepel, glue                            # charts and memo text
)

# set.seed() fixes the random numbers, so the bootstrap and the simulations give the
# same answer every run. 221 is the official CDAR seed.
set.seed(221)

# <- means "gets": the name on the left gets the value on the right.
# ymd() turns text written as year-month-day into a real date.
CLIENT <- "Northbridge University Endowment"
MEETING_DATE <- ymd("2027-01-29")

# Training data: 2018-22. Test data: 2023 to Oct 2026. Live check: November 2026.
DATE_START <- ymd("2018-01-01")
TRAIN_END <- ymd("2022-12-31")
TEST_START <- ymd("2023-01-01")
TEST_END <- ymd("2026-10-31")
LIVE_END <- ymd("2026-11-30")

# IBIT launched on 11 Jan 2024: BTC-USD is used up to and including that day, IBIT after it
IBIT_SPLICE_DATE <- ymd("2024-01-11")

# The three choices (Proposal 2.2): each one is a portfolio. Stocks and bonds stay the same;
# only gold and Bitcoin change.
# tribble() builds a small table row by row; the ~ marks the column names.
CHOICES <-
  tribble(
    ~choice, ~stocks, ~bonds, ~gold, ~btc,
    "SELL",     0.60,   0.28,  0.12, 0.00,
    "HOLD",     0.60,   0.28,  0.08, 0.04,
    "BUY",      0.60,   0.28,  0.06, 0.06
  )

# Yearly ETF fees: GLD (gold) 0.40%, IBIT (Bitcoin) 0.25%
FEE_GLD <- 0.0040
FEE_IBIT <- 0.0025

# Pass/fail rules (Proposal 2.1)
RULE_ALPHA <- 0.05    # significance level for Checks 1-3
RULE_CRASH_Q <- 0.05  # crash day = worst 5% of 2018-22 S&P 500 days
RULE_SAFETY_PP <- 1.0 # HOLD/BUY fail Check 4 if their worst drawdown is > 1.0 pp deeper than SELL's

# Simulation and forecast settings
BLOCK_LEN <- 20   # returns are resampled in 20-day blocks, so runs of losses stay together
REFIT_EVERY <- 21 # re-train the ARIMAX model about once a month
N_PATHS <- 10000  # simulated outcomes per choice (the worst 5% = 500 outcomes)
HORIZON <- 61     # NYSE trading days from 2 Nov 2026 to 29 Jan 2027

# Chart colours (the same as the slides).
# c() combines values into one vector; Bitcoin = ... gives each colour a name.
asset_cols <- c(Bitcoin = "#F47230", Gold = "#257DE0", `S&P 500` = "#00B894")
choice_cols <- c(SELL = "#9DC8F7", HOLD = "#2370CD", BUY = "#0F4A96")

# theme_set() sets the default look for every chart below. theme_minimal() is a plain
# white theme; theme() with element_rect() fills the background white, so ggsave()
# doesn't save see-through PNGs.
theme_set(theme_minimal(base_size = 12) +
            theme(plot.background = element_rect(fill = "white", colour = NA)))


# Block 1: Data pull --------------------------------------------------------------
# Downloads adjusted prices from Yahoo Finance (with CSV backups) and checks the data.

TICKERS <-
  c(
    btc    = "BTC-USD",  # spot Bitcoin
    ibit   = "IBIT",     # BlackRock Bitcoin ETF
    gold   = "GLD",      # gold ETF
    sp500  = "^SP500TR", # S&P 500 total return (dividends reinvested)
    nasdaq = "^NDX",     # Nasdaq-100
    bonds  = "AGG",      # US investment-grade bonds
    vix    = "^VIX",     # stock market fear index
    dxy    = "DX-Y.NYB", # US dollar index
    oil    = "BZ=F"      # Brent crude
  )

# function() creates a new function that can be reused.
# get_close(ticker) downloads one asset and returns a table with a date and a close column.
#   getSymbols() downloads daily prices from Yahoo Finance; auto.assign = FALSE returns
#     the data instead of quietly creating a new object
#   %>% is the pipe: take the result on the left, then do the next step
#   Ad() keeps only the adjusted close, which includes dividends and splits
#   tk_tbl() turns the xts time series into a tibble, with the dates in a "date" column
#   rename(close = 2) calls the 2nd column "close" - rename(new = old)
#   drop_na() removes rows with a missing price
#   filter() keeps particular rows: here, dates up to 30 Nov 2026
get_close <-
  function(ticker) {
    getSymbols(ticker, src = "yahoo", from = DATE_START, auto.assign = FALSE) %>%
      Ad() %>%
      tk_tbl(rename_index = "date") %>%
      rename(close = 2) %>%
      drop_na() %>%
      filter(date <= LIVE_END)
  }

# Set to TRUE to load the saved CSVs instead of downloading
USE_BACKUP <- FALSE

# dir.create() makes the data_raw folder (no warning if it is already there)
dir.create("data_raw", showWarnings = FALSE)

# if (TRUE/FALSE) { } else { } runs the first part when the test is TRUE, otherwise the second.
#   list() makes an empty list that the loop fills; raw[[name]] picks the item with that name
#   a for loop repeats the steps inside { } once for each name
#   names() gives the names of a vector or list (btc, ibit, gold, ...)
#   paste0() joins text with no spaces, e.g. "data_raw/" + "btc" + ".csv"
#   read_csv() reads a CSV file into a tibble; write_csv() saves a tibble as a CSV file
#   map() runs a function on every item and returns a list - here get_close() on every ticker
if (USE_BACKUP) {
  raw <- list()
  for (name in names(TICKERS)) {
    raw[[name]] <-
      read_csv(paste0("data_raw/", name, ".csv"), show_col_types = FALSE) %>%
      filter(date <= LIVE_END)
  }
} else {
  raw <- map(TICKERS, get_close)
  for (name in names(raw)) {
    write_csv(raw[[name]], paste0("data_raw/", name, ".csv"))
  }
}

# One row per asset: date range, number of rows and missing prices (should be 0).
#   bind_rows(.id = "series") stacks the nine tables into one, with a column naming each
#   group_by() + summarise() gives one summary row per series
#   min() and max() give the first and last date; n() counts the rows
#   is.na() is TRUE where a value is missing, so sum(is.na(close)) counts the missing prices
data_audit <-
  raw %>%
  bind_rows(.id = "series") %>%
  group_by(series) %>%
  summarise(start_date = min(date),
            end_date = max(date),
            n_rows = n(),
            n_missing = sum(is.na(close)))

data_audit
write_csv(data_audit, "data_audit_log.csv")

# save.image() saves everything in memory to a file, so load() can bring it back later
save.image("Northbridge_University_Endowment.RData")


# Block 2: Data cleaning ----------------------------------------------------------
# Lines up every asset on US trading days and turns prices into daily returns.

## 2.1 Daily returns ----

# Bitcoin also trades at weekends, so the S&P 500's dates are used as the calendar of US trading days.
#   $ picks one item or column by name (raw$sp500 = the S&P 500 table)
#   select() keeps chosen columns: here only the date
us_days <-
  raw$sp500 %>%
  select(date)

# to_returns(data, name): turns a price table into daily returns on US trading days.
#   inner_join() keeps only the dates found in both tables, so Bitcoin's weekend prices are removed
#   arrange() sorts the rows by date, from oldest to newest
#   mutate() adds a new column. lag(close) is the previous day's price, log() is the natural
#     log, and log(close / lag(close)) is the daily return (each day's change)
#   colnames() renames the columns, so the return column gets the name given (e.g. "r_gold")
to_returns <-
  function(data, name) {
    out <-
      data %>%
      inner_join(us_days, by = "date") %>%       
      arrange(date) %>%
      mutate(ret = log(close / lag(close))) %>%
      select(date, ret) %>%
      drop_na()

    colnames(out) <- c("date", name)
    out
  }

## 2.2 Join BTC-USD and IBIT into one Bitcoin series ----
# Returns are calculated first and then stacked, so the price gap between the two series
# never shows up as a fake crash. Limitation (Proposal 12): BTC-USD closes at midnight UTC,
# 3-4 hours after the US close, which can weaken same-day correlations before 2024.

# slice_head(n = 6) shows the first 6 rows.
# suffix adds _btc and _ibit to the two close columns, so they can be told apart.
raw$btc %>%
  inner_join(raw$ibit, by = "date", suffix = c("_btc", "_ibit")) %>%
  slice_head(n = 6)

# bind_rows() stacks two tables with the same columns on top of each other
r_btc <-
  bind_rows(
    to_returns(raw$btc, "r_btc") %>%
      filter(date <= IBIT_SPLICE_DATE),
    to_returns(raw$ibit, "r_btc") %>%
      filter(date > IBIT_SPLICE_DATE)
  )

# Checks that IBIT tracks Bitcoin closely:
#   to_returns() gives IBIT's daily returns (r_ibit) and Bitcoin's daily returns (r_spot)
#   inner_join() keeps only the days that appear in both
#   cor(r_ibit, r_spot) measures how closely the two move together:
#   1 = always move together, 0 = unrelated, -1 = opposite
to_returns(raw$ibit, "r_ibit") %>%
  inner_join(to_returns(raw$btc, "r_spot"), by = "date") %>%
  summarise(days = n(), correlation = cor(r_ibit, r_spot))

## 2.3 Merge all assets and label the periods ----

# r_vix works like to_returns(), but for the VIX (the stock market's "fear index").
#   inner_join() keeps only US trading days; arrange() sorts the days from oldest to newest
#   close - lag(close) is today's VIX level minus yesterday's (the VIX is measured in points,
#     so the daily change is used instead of a log return)
#   select() keeps only the date and the change; drop_na() removes the first, empty day
r_vix <-
  raw$vix %>%
  inner_join(us_days, by = "date") %>%
  arrange(date) %>%
  mutate(r_vix = close - lag(close)) %>%
  select(date, r_vix) %>%
  drop_na()

# returns: one table with every asset's daily return, one row per US trading day.
#   to_returns() starts with the S&P 500's daily returns
#   inner_join() adds Bitcoin, gold, Nasdaq, bonds and the VIX, matching on date
#   left_join() adds the US dollar and oil, keeping the day even if their price is missing
#   arrange() sorts the days from oldest to newest
#   case_when() labels each day: train (2018-22), test (2023 to Oct 2026) or live_nov2026
returns <-
  to_returns(raw$sp500, "r_sp500") %>%
  inner_join(r_btc, by = "date") %>%
  inner_join(to_returns(raw$gold, "r_gold"), by = "date") %>%
  inner_join(to_returns(raw$nasdaq, "r_nasdaq"), by = "date") %>%
  inner_join(to_returns(raw$bonds, "r_bonds"), by = "date") %>%
  left_join(to_returns(raw$dxy, "r_dxy"), by = "date") %>%
  left_join(to_returns(raw$oil, "r_oil"), by = "date") %>%
  inner_join(r_vix, by = "date") %>%
  arrange(date) %>%
  mutate(era = case_when(
    date <= TRAIN_END ~ "train",
    date <= TEST_END ~ "test",
    TRUE ~ "live_nov2026"
  ))

# count() counts the rows in each group: trading days per period
returns %>%
  count(era)

# nrow() counts the rows of a table: S&P 500 days before minus after the merge (should be 0)
nrow(to_returns(raw$sp500, "r_sp500")) - nrow(returns)

## 2.4 Sanity checks and the train/test split ----

# tk_summary_diagnostics() summarises the date column: first and last date and the gaps
# between dates. diff.minimum of 1 means there are no duplicate dates.
returns %>%
  tk_summary_diagnostics(.date_var = date)

# Chart: yearly volatility of Bitcoin, gold and the S&P 500.
# filter(era != "live_nov2026") leaves out the live check (November 2026).
# summarise(sd() * sqrt(252)) takes each asset's typical daily move (standard deviation)
#   and scales it up to a year (252 trading days).
# pivot_longer() turns the 3 columns (Bitcoin, Gold, S&P 500) into 3 rows, one row per bar.
# ggplot() + geom_col() draws one bar per asset; geom_text() writes the % on top;
#   scale_fill_manual() sets the bar colours.
returns %>%
  filter(era != "live_nov2026") %>%
  summarise(Bitcoin = sd(r_btc) * sqrt(252),
            Gold = sd(r_gold) * sqrt(252),
            `S&P 500` = sd(r_sp500) * sqrt(252)) %>%
  pivot_longer(cols = everything(), names_to = "asset", values_to = "volatility") %>%
  ggplot(aes(x = asset, y = volatility, fill = asset)) +
  geom_col(width = 0.6) +
  geom_text(aes(label = percent(volatility, accuracy = 1)), vjust = -0.4) +
  scale_y_continuous(labels = percent) +
  scale_fill_manual(values = asset_cols) +
  theme(legend.position = "none") +
  labs(title = "How bumpy is each asset?",
       subtitle = "Yearly volatility: the typical size of a year's ups and downs, 2018 to Oct 2026",
       x = NULL, y = "Yearly volatility")

# Chart: growth of $1.
# filter(era != "live_nov2026") leaves out the live check (November 2026).
# transmute(exp(cumsum())) adds up each asset's daily returns so far and turns the total
#   into the value of $1 on that day.
# pivot_longer(cols = -date) turns the 3 asset columns into rows, one row per asset per day.
# ggplot() + geom_line() draws one line per asset;
#   scale_y_log10(labels = dollar) shows the y-axis in $ on a log scale, so all three lines fit.
returns %>%
  filter(era != "live_nov2026") %>%
  transmute(date,
            Bitcoin = exp(cumsum(r_btc)),
            Gold = exp(cumsum(r_gold)),
            `S&P 500` = exp(cumsum(r_sp500))) %>%
  pivot_longer(cols = -date, names_to = "asset", values_to = "value") %>%
  ggplot(aes(x = date, y = value, colour = asset)) +
  geom_line() +
  scale_y_log10(labels = dollar) +
  scale_colour_manual(values = asset_cols) +
  labs(title = "Growth of $1, January 2018 to October 2026",
       x = NULL, y = "Value (log scale)", colour = NULL)

train_tbl <-
  returns %>%
  filter(era == "train")

test_tbl <-
  returns %>%
  filter(era == "test")

save.image("Northbridge_University_Endowment.RData")

# Block 3: Check 1 (normal days) - does Bitcoin move like gold or like stocks? ----
# Pass if Bitcoin is reliably closer to gold than to the S&P 500 AND has no significant
# positive link to stocks.

# check_1(data): runs Check 1 on one period and returns a list of results.
#   tibble() builds a table column by column
#   method = "spearman" makes cor() use ranks instead of returns, so extreme days can't skew it
#   gap() = Bitcoin's correlation with gold minus its correlation with the S&P 500.
#     Above 0 means Bitcoin is closer to gold.
#   as.matrix() puts the three return columns into the shape that tsboot() needs
#   tsboot() rebuilds the period 1,000 times from random 20-day blocks and works out the gap each time
#   quantile(c(0.025, 0.975)) keeps the middle 95% of those 1,000 gaps (the 95% range)
#   cor.test() tests whether Bitcoin's correlation with the S&P 500 is significantly above 0
#   pass is TRUE only if the whole 95% range is above 0 AND Bitcoin has no significant
#     positive correlation with the S&P 500
#   list() bundles all the results into one object

check_1 <-
  function(data) {
    cor_table <-
      tibble(
        pair = c("BTC-Gold", "BTC-S&P500"),
        pearson = c(cor(data$r_btc, data$r_gold), cor(data$r_btc, data$r_sp500)),
        spearman = c(cor(data$r_btc, data$r_gold, method = "spearman"),
                     cor(data$r_btc, data$r_sp500, method = "spearman"))
      )

    # gap above 0 = Bitcoin tracks gold more closely than stocks
    gap <-
      function(x) cor(x[, 1], x[, 2]) - cor(x[, 1], x[, 3])

    set.seed(221)
    gap_boot <-
      tsboot(as.matrix(data[, c("r_btc", "r_gold", "r_sp500")]),
             statistic = gap, R = 1000, l = BLOCK_LEN, sim = "fixed")
    gap_ci <- quantile(gap_boot$t, c(0.025, 0.975))

    sp_test <- cor.test(data$r_btc, data$r_sp500)

    pass <- gap_ci[1] > 0 & !(sp_test$p.value < RULE_ALPHA & sp_test$estimate > 0)

    list(cor_table = cor_table,
         gap = gap_boot$t0,
         gap_ci = gap_ci,
         pass = unname(pass),
         sp_p = sp_test$p.value,
         sp_ci = sp_test$conf.int)
  }

check1_train <- check_1(train_tbl)
check1_test <- check_1(test_tbl)
check1_train
check1_test

# How to read: if Pearson and Spearman are close, the result is not driven by a few extreme days.
# A higher correlation means the two assets move together more closely.

# Chart: Bitcoin's correlation with gold and with the S&P 500 in each period.
# bind_rows(.id = "period") stacks the 2018-22 and 2023-26 tables, with a column naming the period.
# recode() renames the pairs, so the legend reads "Gold" and "S&P 500" (BTC-Gold becomes Gold).
# ggplot() + geom_col(position_dodge()) draws the gold and S&P 500 bars side by side in each period.
# geom_text(round(pearson, 2)) writes each correlation, rounded to 2 decimals, on top of its bar.
bind_rows(`2018-22` = check1_train$cor_table,
          `2023-26` = check1_test$cor_table,
          .id = "period") %>%
  mutate(pair = recode(pair, `BTC-Gold` = "Gold", `BTC-S&P500` = "S&P 500")) %>%
  ggplot(aes(x = period, y = pearson, fill = pair)) +
  geom_col(position = position_dodge(width = 0.8), width = 0.7) +
  geom_text(aes(label = round(pearson, 2)),
            position = position_dodge(width = 0.8), vjust = -0.4) +
  scale_fill_manual(values = asset_cols) +
  labs(title = "Check 1: does Bitcoin move more with gold or with stocks?",
       subtitle = "Correlation with Bitcoin's daily returns. To pass, the gold bar must be the taller one.",
       x = NULL, y = "Correlation with Bitcoin", fill = NULL)

## 3.1 90-day rolling correlation ----
# Has Bitcoin's behaviour changed over time? 90 trading days is long enough to smooth out
# daily noise but short enough to show lasting changes.

# slide2_dbl() works out the correlation over the last 90 days, then moves forward one day and repeats.
# .before = 89 means "today plus the 89 days before" (making it 90 days in total).
# .complete = TRUE leaves the first 89 days blank, as they have not reached 90 days yet.
rolling_tbl <-
  returns %>%
  mutate(btc_gold = slide2_dbl(r_btc, r_gold, cor, .before = 89, .complete = TRUE),
         btc_sp500 = slide2_dbl(r_btc, r_sp500, cor, .before = 89, .complete = TRUE)) %>%
  drop_na(btc_gold)

# geom_hline() draws a dashed line at 0: above it, gold or the S&P 500 moves the same way as
# Bitcoin; below it, the opposite way.
rolling_tbl %>%
  select(date, `With gold` = btc_gold, `With S&P 500` = btc_sp500) %>%
  pivot_longer(cols = -date, names_to = "pair", values_to = "correlation") %>%
  ggplot(aes(x = date, y = correlation, colour = pair)) +
  geom_line() +
  geom_hline(yintercept = 0, linetype = "dashed") +
  scale_colour_manual(values = c(`With gold` = "#257DE0", `With S&P 500` = "#00B894")) +
  labs(title = "90-day rolling correlation with Bitcoin",
       subtitle = "Higher line = moves more with Bitcoin. To pass Check 1, the gold line should be on top.",
       x = NULL, y = "Correlation", colour = NULL)

# How to read: above 0 = moves in the same direction as Bitcoin, below 0 = the opposite.

## 3.2 Similarity map (MDS) ----
# Turns the correlations between 5 assets into distances (1 - correlation) on a 2D map.
# Assets that move together sit close together.
cor_matrix <-
  test_tbl %>%
  select(Bitcoin = r_btc, Gold = r_gold, `S&P 500` = r_sp500, Nasdaq = r_nasdaq, Bonds = r_bonds) %>%
  cor()

# as.dist() turns the matrix into distances.
# cmdscale() (multidimensional scaling) finds 2D positions whose distances match them as closely as possible.
mds <- cmdscale(as.dist(1 - cor_matrix), k = 2)

# tibble() makes a table of each asset's name and its position on the map (left-right, up-down).
# geom_point() draws a dot for each asset.
# geom_label_repel() adds the name labels and pushes them apart so they don't overlap.
# set.seed(221) keeps the labels in the same place on every run.
# theme_bw() gives a white background with a grey grid.
set.seed(221)
tibble(asset = rownames(mds), dim1 = mds[, 1], dim2 = mds[, 2]) %>%
  ggplot(aes(x = dim1, y = dim2, label = asset)) +
  geom_point(size = 3) +
  geom_label_repel() +
  labs(title = "Assets that move together sit close together (2023-Oct 2026)", x = NULL, y = NULL) +
  theme_bw()

## 3.3 Cointegration: do the prices stay tied together in the long run? ----
# Engle-Granger test: fits a best-fit line between Bitcoin's and gold's prices, then tests whether
# the gap from that line keeps returning to normal (mean reversion), like a stretched rubber band.
log_prices <-
  raw$btc %>%
  select(date, btc = close) %>%
  inner_join(
    raw$gold %>%
      select(date, gold = close),
    by = "date"
  ) %>%
  inner_join(us_days, by = "date")

# lm(log(btc) ~ log(gold)) fits the best-fit line between Bitcoin's and gold's prices (linear regression).
# residuals() gives the gap from that line on each day.
# ur.df() tests whether that gap keeps returning to normal (Augmented Dickey-Fuller test).
# summary() prints the result.
coint_fit <- lm(log(btc) ~ log(gold), data = log_prices)

ur.df(residuals(coint_fit), type = "drift", selectlags = "AIC") %>%
  summary()

# How to read:
# tau2 is the test statistic. The more negative it is, the more strongly the gap
# between Bitcoin's and gold's prices returns to normal.
# Below -3.34 means the gap returns to normal, so the prices are tied together.
# Between -3.34 and 0 means it does not, so the prices drift apart.
# (Use -3.34, the Engle-Granger cutoff, not the -2.86 that ur.df prints.)

## 3.4 Weekly double-check (Proposal 3.2) ----
# BTC-USD's price is taken a few hours after the US close, so the same move can land on
# different days for Bitcoin and for stocks. Adding daily returns up into weekly returns
# removes most of that timing gap.
# floor_date(date, "week") gives every day a week label: the date its week starts on (Sunday).
# group_by(era, week) + summarise(sum) adds up the daily returns in each week.
weekly_tbl <-
  returns %>%
  mutate(week = floor_date(date, "week")) %>%
  group_by(era, week) %>%
  summarise(across(c(r_btc, r_gold, r_sp500), sum), .groups = "drop")

weekly_tbl %>%
  filter(era != "live_nov2026") %>%
  group_by(era) %>%
  summarise(btc_gold = cor(r_btc, r_gold), btc_sp500 = cor(r_btc, r_sp500))

# How to read: if btc_sp500 is higher than btc_gold here, just like in the daily results,
# the time-zone gap doesn't change Check 1.

save.image("Northbridge_University_Endowment.RData")

# Block 4: Check 2 (crash days) - when stocks crash, does Bitcoin hold up like gold? ----
# A crash day = an S&P 500 day in the worst 5% of the training data. Section 4.4 also scores 21 market events.

## 4.1 Flag crash days ----
# The crash cutoff uses only the training data (2018-22), so the test data cannot affect it.
# quantile(r_sp500, 0.05) finds the daily fall that only 5% of days were worse than.
# mutate(crash_day = r_sp500 <= crash_cutoff) marks every day at or below that fall as a crash day (TRUE).
crash_cutoff <- quantile(train_tbl$r_sp500, RULE_CRASH_Q)

returns <-
  returns %>%
  mutate(crash_day = r_sp500 <= crash_cutoff)

train_tbl <-
  returns %>%
  filter(era == "train")

test_tbl <-
  returns %>%
  filter(era == "test")

crash_cutoff

# sum() of TRUE/FALSE counts the TRUEs: the number of crash days in 2023-26
sum(test_tbl$crash_day)

# How to read: crash_cutoff is the daily S&P 500 fall that counts as a crash.
# The count is how many test days crossed it (fewer than in 2018-22 means a calmer period).

## 4.2 Crash beta ----
# How much each asset moves for each 1% move in the S&P 500, on crash days only.

# crash_beta(data, asset) measures how much an asset falls when stocks crash. It gives one row of results.
# filter(crash_day) keeps only the crash days.
# reformulate("r_sp500", response = asset) writes the formula, e.g. r_btc ~ r_sp500.
# lm() draws a best-fit line. Its slope is the crash beta.
# NeweyWest() + coeftest() re-check the slope, allowing for bad days coming in clusters.
# tidy() turns the result into a table; filter(term == "r_sp500") keeps the slope row.
# pt(..., lower.tail = FALSE) gives the p-value: small = the asset really does fall with stocks.
crash_beta <-
  function(data, asset) {
    crash_days <-
      data %>%
      filter(crash_day)

    fit <- lm(reformulate("r_sp500", response = asset), data = crash_days)

    coeftest(fit, vcov = NeweyWest(fit)) %>%
      tidy() %>%
      filter(term == "r_sp500") %>%
      transmute(asset = asset,
                crash_beta = estimate,
                std.error,
                p_falls_with_stocks = pt(statistic, df = nrow(crash_days) - 2, lower.tail = FALSE))
  }

crash_beta(train_tbl, "r_btc")
crash_beta(train_tbl, "r_gold")
crash_beta(test_tbl, "r_btc")
crash_beta(test_tbl, "r_gold")

# How to read: crash_beta 1.5 = falls 1.5% when stocks fall 1%;
# 0 = does not react to crashes;
# below 0 = rises when stocks crash (the sign of a safe haven).

## 4.3 Crash-day average and the Check 2 verdict ----

# crash_average(data, asset) works out the asset's average return on crash days, with a 95% range.
# data[[asset]] picks the asset's column; [data$crash_day] keeps only the crash days.
# t.test() gives the average ($estimate) and the 95% range ($conf.int).
# tibble() puts it all in one row: asset, number of crash days, average, range low, range high.
crash_average <-
  function(data, asset) {
    t_result <- t.test(data[[asset]][data$crash_day])

    tibble(asset = asset,
           crash_days = sum(data$crash_day),
           crash_mean = unname(t_result$estimate),
           ci_low = t_result$conf.int[1],
           ci_high = t_result$conf.int[2])
  }

# check_2(data) runs Check 2 on one period (training data or test data).
# In each table, row 1 = Bitcoin, row 2 = gold.
# bind_rows() puts Bitcoin's and gold's results into one table.
# pass is TRUE only if BOTH are true for Bitcoin:
#   1. it does not significantly fall with stocks (p-value 0.05 or more), and
#   2. its crash-day 95% range reaches 0 (ci_high is 0 or more).
# list() bundles the two tables and the pass result.
check_2 <-
  function(data) {
    betas <- bind_rows(crash_beta(data, "r_btc"), crash_beta(data, "r_gold"))
    averages <- bind_rows(crash_average(data, "r_btc"), crash_average(data, "r_gold"))
    pass <- betas$p_falls_with_stocks[1] >= RULE_ALPHA & averages$ci_high[1] >= 0

    list(betas = betas, averages = averages, pass = pass)
  }

check2_train <- check_2(train_tbl)
check2_test <- check_2(test_tbl)
check2_train
check2_test

# How to read: p_falls_with_stocks below 0.05 = it really does fall with stocks.
# ci_low and ci_high both below 0 = it reliably loses money on crash days.
# pass = FALSE means Check 2 failed.

# Average return on crash days and calm days (Proposal 4.2)
# filter(era != "live_nov2026") leaves out November 2026.
# group_by(era, crash_day) splits the days into 4 groups:
# 2018-22 calm, 2018-22 crash, 2023-26 calm, 2023-26 crash.
# summarise(n(), mean()) counts the days in each group and works out each asset's average daily return.
crash_calm_tbl <-
  returns %>%
  filter(era != "live_nov2026") %>%
  group_by(era, crash_day) %>%
  summarise(days = n(),
            btc_avg = mean(r_btc),
            gold_avg = mean(r_gold),
            sp500_avg = mean(r_sp500),
            .groups = "drop")

crash_calm_tbl

# How to read: a safe haven does about the same on crash days (TRUE) and calm days (FALSE).
# If btc_avg is much lower on crash days, Bitcoin gets dragged down with stocks.

# Chart: average return on crash days, Bitcoin vs gold vs the S&P 500.
# filter(crash_day) keeps only the crash-day rows.
# pivot_longer() turns the 3 asset columns into rows, one row per bar.
# factor(levels = ...) puts 2018-22 before 2023-26 on the x-axis.
# geom_col(position_dodge()) draws the bars side by side; geom_text() writes the % on each bar.
crash_calm_tbl %>%
  filter(crash_day) %>%
  select(era, Bitcoin = btc_avg, Gold = gold_avg, `S&P 500` = sp500_avg) %>%
  pivot_longer(cols = -era, names_to = "asset", values_to = "avg_return") %>%
  mutate(period = recode(era, train = "2018-22", test = "2023-26"),
         period = factor(period, levels = c("2018-22", "2023-26"))) %>%
  ggplot(aes(x = period, y = avg_return, fill = asset)) +
  geom_col(position = position_dodge(width = 0.8), width = 0.7) +
  geom_hline(yintercept = 0) +
  geom_text(aes(label = percent(avg_return, accuracy = 0.01)),
            position = position_dodge(width = 0.8), vjust = 1.4, size = 3.5) +
  scale_y_continuous(labels = percent) +
  scale_fill_manual(values = asset_cols) +
  labs(title = "Check 2: what happens to each asset on stock-crash days?",
       subtitle = "Average daily return on the worst 5% of S&P 500 days. A safe haven stays near 0.",
       x = NULL, y = "Average return on crash days", fill = NULL)

## 4.4 Crisis scorecard (21 events) ----
# For 21 market events: each asset's total gain or loss, and its worst single day.
# One-day events (e.g. the 2020 halving) use a short window around that day, e.g. 8-14 May 2020.

# tribble() lists the 21 events with their start and end dates; ymd() turns the text into real dates.
# map2() cuts out each event's days from the returns table.
# exp(sum()) - 1 adds up each asset's daily changes into one total % for the event.
# exp(min()) - 1 finds each asset's single worst day in the event.
# print(n = Inf) shows all 21 rows; write_csv() saves them as crisis_table.csv.

crisis_windows <-
  tribble(
    ~event,                                   ~start,       ~end,
    "Q4 2018 Fed rate-hike sell-off",         "2018-10-03", "2018-12-24",
    "COVID-19 market crash",                  "2020-02-19", "2020-03-23",
    "2020 Bitcoin halving",                   "2020-05-08", "2020-05-14",
    "2020-21 stimulus and corporate buying",  "2020-10-01", "2021-11-10",
    "China mining ban",                       "2021-05-19", "2021-06-21",
    "2022 rate-hike bear market + Ukraine",   "2022-01-03", "2022-10-12",
    "Terra/LUNA and crypto lender collapse",  "2022-05-07", "2022-06-30",
    "FTX exchange collapse",                  "2022-11-08", "2022-11-21",
    "SVB and Credit Suisse banking crisis",   "2023-03-08", "2023-03-20",
    "Gaza war",                               "2023-10-07", "2023-10-31",
    "US spot Bitcoin ETF approval",           "2024-01-10", "2024-01-17",
    "2024 Bitcoin halving",                   "2024-04-17", "2024-04-24",
    "Yen carry-trade unwind",                 "2024-07-31", "2024-08-07",
    "2024 US election rally",                 "2024-11-05", "2024-11-15",
    "Strategic Bitcoin Reserve order",        "2025-03-03", "2025-03-10",
    "US tariff shock",                        "2025-04-02", "2025-04-08",
    "Israel-Iran 12-day war",                 "2025-06-13", "2025-06-24",
    "Oct 2025 crypto liquidation crash",      "2025-10-10", "2025-10-14",
    "Gold sell-off / Fed chair nomination",   "2026-01-30", "2026-02-03",
    "US-Iran conflict",                       "2026-02-28", "2026-03-31",
    "Late-2026 market sell-off",              "2026-10-01", "2026-10-31"
  ) %>%
  mutate(start = ymd(start), end = ymd(end))

# map2(start, end) takes each event's start and end date and cuts out the days in between.
#   Each event's days are kept as a small table in a column called window.
# map_int(window, nrow) counts the days in each event.
# map_dbl(window, ~ exp(sum(...)) - 1) adds up each asset's daily changes into one total % per event.
# map_dbl(window, ~ exp(min(...)) - 1) finds each asset's worst single day per event.
# select(-window) removes the small tables once they are no longer needed (minus = drop).
crisis_table <-
  crisis_windows %>%
  mutate(window = map2(start, end, ~ filter(returns, date >= .x, date <= .y)),
         days = map_int(window, nrow),
         sp500_total = map_dbl(window, ~ exp(sum(.x$r_sp500)) - 1),
         btc_total = map_dbl(window, ~ exp(sum(.x$r_btc)) - 1),
         gold_total = map_dbl(window, ~ exp(sum(.x$r_gold)) - 1),
         sp500_worst_day = map_dbl(window, ~ exp(min(.x$r_sp500)) - 1),
         btc_worst_day = map_dbl(window, ~ exp(min(.x$r_btc)) - 1),
         gold_worst_day = map_dbl(window, ~ exp(min(.x$r_gold)) - 1)) %>%
  select(-window)

# mutate(across(percent())) shows the totals and worst days as % for printing.
# print(n = Inf) shows all 21 rows (R normally shows only the first 10).
# write_csv() saves the table with plain numbers (-0.335), so they can still be used in calculations.
crisis_table %>%
  mutate(across(sp500_total:gold_worst_day, ~ percent(.x, accuracy = 0.1))) %>%
  print(n = Inf)

write_csv(crisis_table, "crisis_table.csv")

# How to read: columns ending in _total = gain or loss over the whole event;
# columns ending in _worst_day = the single worst day in that event.

# Chart: the events where stocks fell 4% or more. Did Bitcoin hold up like gold?
# filter(sp500_total <= -0.04) keeps only the events where the S&P 500 fell 4% or more (8 events).
# pivot_longer() turns the 3 asset columns into rows, one row per bar.
# fct_reorder() sorts the events so the worst sell-offs are placed together.
# ggplot(aes(x = total, y = event)) + geom_col() draws the bars sideways, one group per event.
# geom_vline(xintercept = 0) draws the 0 line: bars to the left = lost money.
# scale_x_continuous(labels = percent) shows the x-axis as %.
crisis_table %>%
  filter(sp500_total <= -0.04) %>%
  select(event, `S&P 500` = sp500_total, Bitcoin = btc_total, Gold = gold_total) %>%
  pivot_longer(cols = -event, names_to = "asset", values_to = "total") %>%
  mutate(event = fct_reorder(event, total, .fun = min)) %>%
  ggplot(aes(x = total, y = event, fill = asset)) +
  geom_col(position = position_dodge(width = 0.8), width = 0.75) +
  geom_vline(xintercept = 0) +
  scale_x_continuous(labels = percent) +
  scale_fill_manual(values = asset_cols) +
  labs(title = "Bitcoin, gold and stocks in the worst stock sell-offs",
       subtitle = "Events where the S&P 500 fell 4% or more. Bars to the left of 0 = lost money.",
       x = "Total return over the event", y = NULL, fill = NULL)

save.image("Northbridge_University_Endowment.RData")

# Block 5: Check 3 (market timing) - can yesterday's markets predict Bitcoin today? ----
# Every model is compared with the 0% benchmark: always predicting a 0% return for the next day.

## 5.1 Previous day's asset returns ----
# Each asset's return is shifted back one day, so each model uses only the previous day's values.

# assets lists the 6 shifted columns: the previous day's S&P 500, Nasdaq, gold, US dollar, oil and VIX.

assets <- c("lag_sp500", "lag_nasdaq", "lag_gold", "lag_dxy", "lag_oil", "lag_vix")

# lag() shifts a column down one row, so each row holds the previous day's value.
# drop_na(all_of(assets)) removes days where any of the 6 values is missing.
# all_of() lets the column names be passed as a vector.
model_tbl <-
  returns %>%
  filter(era != "live_nov2026") %>%
  mutate(lag_sp500 = lag(r_sp500),
         lag_nasdaq = lag(r_nasdaq),
         lag_gold = lag(r_gold),
         lag_dxy = lag(r_dxy),
         lag_oil = lag(r_oil),
         lag_vix = lag(r_vix)) %>%
  drop_na(all_of(assets)) %>%
  select(date, era, r_btc, all_of(assets))

# Training data (2018-22) and test data (2023 to Oct 2026); select(-era) drops the era column.
model_train <-
  model_tbl %>%
  filter(era == "train") %>%
  select(-era)

model_test <-
  model_tbl %>%
  filter(era == "test") %>%
  select(-era)

# zero_rmse = the typical error of the 0% benchmark (^2 = squared).
# Every model has to beat this number.
zero_rmse <- sqrt(mean(model_test$r_btc^2))

## 5.2 Four-model race (context only) ----
# Each model is trained on the training data (2018-22) and scored on the test data (2023 to Oct 2026).

# time_series_split() splits by date, not at random: the last nrow(model_test) days become the test data,
# and everything before them is the training data. training() and testing() return each part.
btc_split <-
  model_tbl %>%
  select(-era) %>%
  time_series_split(date_var = date,
                    assess = nrow(model_test),
                    cumulative = TRUE)

# Model 1, ARIMA: predicts Bitcoin from its own past moves only.
# arima_reg() + set_engine("auto_arima") lets R pick the best ARIMA settings; fit() trains it.
fit_arima <-
  arima_reg() %>%
  set_engine("auto_arima") %>%
  fit(r_btc ~ date, data = training(btc_split))

# Model 2, ARIMAX: Bitcoin's own past returns plus the previous day's returns of the 6 assets.
fit_arimax <-
  arima_reg() %>%
  set_engine("auto_arima") %>%
  fit(r_btc ~ date + lag_sp500 + lag_nasdaq + lag_gold + lag_dxy + lag_oil + lag_vix,
      data = training(btc_split))

# recipe() is the list of prep steps, used by models 3 and 4:
#   r_btc ~ . means "predict Bitcoin's return from all the other columns".
#   step_rm(date) removes the date, because these models only use the 6 assets.
#   step_normalize() puts every asset on the same scale (average 0, typical size 1).
asset_recipe <-
  recipe(r_btc ~ ., data = training(btc_split)) %>%
  step_rm(date) %>%
  step_normalize(all_numeric_predictors())

# Model 3, linear regression: draws a best-fit line from the 6 assets to Bitcoin's return.
lm_spec <-
  linear_reg() %>%
  set_engine("lm")

# Model 4, ridge regression: like model 3, but it shrinks each asset's weight towards 0,
# so it doesn't overreact to patterns that only happened once in 2018-22.
ridge_spec <-
  linear_reg(penalty = 0.01, mixture = 0) %>%
  set_engine("glmnet")

# workflow() joins the prep steps (add_recipe) and the model (add_model),
# so fit() does the prep and the training in one go.
wf_lm <-
  workflow() %>%
  add_recipe(asset_recipe) %>%
  add_model(lm_spec) %>%
  fit(training(btc_split))

wf_ridge <-
  workflow() %>%
  add_recipe(asset_recipe) %>%
  add_model(ridge_spec) %>%
  fit(training(btc_split))

# modeltime_table() puts the 4 models in one table so they can be compared.
# update_model_description() gives models 2, 3 and 4 clear names for the results table.
# modeltime_calibrate() makes each model forecast the test data and records each forecast error.
# modeltime_accuracy() turns those errors into scores: mae and rmse (smaller = better).

# race_leaderboard:
# select() keeps the model name, mae and rmse.
# mutate(rmse_vs_zero = rmse / zero_rmse) compares each model with the 0% benchmark.
# arrange() sorts the models from best to worst.
btc_calib <-
  modeltime_table(fit_arima, fit_arimax, wf_lm, wf_ridge) %>%
  update_model_description(2, "ARIMAX (yesterday's markets)") %>%
  update_model_description(3, "LINEAR REGRESSION") %>%
  update_model_description(4, "RIDGE") %>%
  modeltime_calibrate(new_data = testing(btc_split))

race_leaderboard <-
  btc_calib %>%
  modeltime_accuracy() %>%
  select(.model_desc, mae, rmse) %>%
  mutate(rmse_vs_zero = rmse / zero_rmse) %>%
  arrange(rmse_vs_zero)

# round(.x, 5) keeps 5 decimals, and as.data.frame() makes R print them all (the models are almost tied).
race_leaderboard %>%
  mutate(across(c(mae, rmse, rmse_vs_zero), ~ round(.x, 5))) %>%
  as.data.frame()

# How to read: rmse_vs_zero below 1 = beats the 0% benchmark; 1 = no better; above 1 = worse.
# ARIMA and ARIMAX here forecast all of 2023-26 in one go from the end of 2022,
# so their forecasts fade to about 0. The fair test is the day-by-day test in 5.3.

# Second benchmark: always predicting the 2018-22 average return.
# A ratio near 1 = no better than the 0% benchmark.
mean_rmse <- sqrt(mean((model_test$r_btc - mean(model_train$r_btc))^2))
mean_rmse / zero_rmse

# Scores on the training data (2018-22), to compare with the test scores.
# If a model scored much better here than on the test data, it would be memorising patterns
# in the training data (overfitting).
modeltime_table(fit_arima, fit_arimax, wf_lm, wf_ridge) %>%
  modeltime_calibrate(new_data = training(btc_split)) %>%
  modeltime_accuracy() %>%
  mutate(rmse_vs_zero = rmse / sqrt(mean(model_train$r_btc^2))) %>%
  select(.model_desc, train_rmse = rmse, rmse_vs_zero)

## 5.3 Walk-forward test (the Check 3 verdict) ----
# Forecasts the test data one day at a time: each forecast uses only earlier days, and the
# model is re-trained every 21 trading days (about monthly).

# An empty results table with one row per test day; the loop below fills it in (NA_real_ = blank number).
arimax_test <-
  tibble(date = model_test$date, actual = model_test$r_btc,
         pred = NA_real_, lo80 = NA_real_, hi80 = NA_real_,
         lo95 = NA_real_, hi95 = NA_real_)

# How the loop works:
#   seq_len(n) gives 1, 2, ..., n. history = all training days plus the test days before
#     day i (seq_len(0) is empty, so on day 1 history is just the training days).
#   %% gives the remainder after dividing, so (i - 1) %% 21 == 0 on days 1, 22, 43, ...
#   Arima(order = c(1, 0, 1), xreg = ...) estimates a new ARIMAX with the six assets.
#     Arima(model = arimax_fit) keeps the old weights and just reads in the newer days.
#   forecast(level = c(80, 95)) predicts the next day: $mean is the forecast and
#     $lower / $upper are the edges of the ranges (column 1 = 80%, column 2 = 95%).
for (i in seq_len(nrow(model_test))) {
  history <- bind_rows(model_train, model_test[seq_len(i - 1), ])

  if ((i - 1) %% REFIT_EVERY == 0) {
    arimax_fit <- Arima(history$r_btc, order = c(1, 0, 1), xreg = as.matrix(history[assets]))
  } else {
    arimax_fit <- Arima(history$r_btc, model = arimax_fit, xreg = as.matrix(history[assets]))
  }

  fc <- forecast(arimax_fit, xreg = as.matrix(model_test[i, assets]), level = c(80, 95))
  arimax_test$pred[i] <- fc$mean[1]
  arimax_test$lo80[i] <- fc$lower[1, 1]
  arimax_test$hi80[i] <- fc$upper[1, 1]
  arimax_test$lo95[i] <- fc$lower[1, 2]
  arimax_test$hi95[i] <- fc$upper[1, 2]
}

# Diebold-Mariano test: are ARIMAX's errors significantly smaller than the 0% benchmark's?
# dm.test() compares two sets of forecast errors; alternative = "less" tests whether the first
# set (ARIMAX) is smaller, and h = 1 means one-day-ahead forecasts.
dm_result <-
  dm.test(e1 = arimax_test$actual - arimax_test$pred,
          e2 = arimax_test$actual,
          alternative = "less", h = 1)

check3 <-
  arimax_test %>%
  summarise(rmse_ratio = sqrt(mean((actual - pred)^2)) / sqrt(mean(actual^2)),
            inside_80pc = mean(actual >= lo80 & actual <= hi80),
            inside_95pc = mean(actual >= lo95 & actual <= hi95),
            dm_p = dm_result$p.value)

# Pass only if the errors are smaller (ratio < 1) AND the difference is significant (DM p < 0.05)
check3_pass <- check3$rmse_ratio < 1 & check3$dm_p < RULE_ALPHA

check3
check3_pass

# How to read: rmse_ratio below 1 = smaller errors than the 0% benchmark. inside_80pc and inside_95pc
# should be close to 0.80 and 0.95.

# Chart: every forecast's error compared with the 0% benchmark.
#   reorder() sorts the bars by their value; coord_flip() turns the bars sideways so the
#     long names fit
#   sprintf("%.3f", x) writes a number with exactly 3 decimals
#   fill = method == "..." is TRUE for the ARIMAX bar only, so it gets its own colour
#   expand_limits(y = 1.2) leaves room on the right for the labels
error_tbl <-
  tibble(method = c("Guess 0% every day", "Guess the 2018-22 average",
                    race_leaderboard$.model_desc, "ARIMAX walk-forward (Check 3)"),
         error_vs_zero = c(1, mean_rmse / zero_rmse,
                           race_leaderboard$rmse_vs_zero, check3$rmse_ratio))

error_tbl %>%
  ggplot(aes(x = reorder(method, error_vs_zero), y = error_vs_zero,
             fill = method == "ARIMAX walk-forward (Check 3)")) +
  geom_col(width = 0.6) +
  geom_hline(yintercept = 1, linetype = "dashed", colour = "#B02A2A") +
  geom_text(aes(label = sprintf("%.3f", error_vs_zero)), hjust = -0.1) +
  scale_fill_manual(values = c(`TRUE` = "#F47230", `FALSE` = "grey65")) +
  expand_limits(y = 1.2) +
  coord_flip() +
  theme(legend.position = "none") +
  labs(title = "Check 3: does any model beat guessing 0%?",
       subtitle = "Error compared with guessing 0% (dashed line = 1). Below 1 = better.",
       x = NULL, y = "Error vs the 0% guess")

# Chart: what Bitcoin did each month against what ARIMAX forecast.
# Adding up a month's daily log returns gives that month's log return.
arimax_test %>%
  mutate(month = floor_date(date, "month")) %>%
  group_by(month) %>%
  summarise(Actual = sum(actual), Forecast = sum(pred)) %>%
  pivot_longer(cols = c(Actual, Forecast), names_to = "series", values_to = "monthly_return") %>%
  ggplot(aes(x = month, y = monthly_return, colour = series)) +
  geom_hline(yintercept = 0) +
  geom_line(linewidth = 0.9) +
  scale_y_continuous(labels = percent) +
  scale_colour_manual(values = c(Actual = "grey45", Forecast = "#F47230")) +
  labs(title = "Check 3: the forecast barely moves while Bitcoin swings",
       subtitle = "Bitcoin's monthly return (grey) against the ARIMAX forecast (orange), 2023 to Oct 2026",
       x = NULL, y = "Monthly return", colour = NULL)


# Block 6: Check 4 (portfolio impact) - how does each choice change the fund's returns and losses? ----

## 6.1 Daily fund return for each choice, after fees ----

# fund_return(): the fund's daily return for one choice.
#   filter(CHOICES, choice == ch) picks that choice's row of weights (w$stocks, w$gold, ...)
#   exp(r) - 1 turns a log return back into a simple % return, which can be weighted and added
#   The last line takes 1/252 of each yearly fee off every trading day. The weights are reset every day.
fund_return <-
  function(r_sp500, r_bonds, r_gold, r_btc, ch) {
    w <- filter(CHOICES, choice == ch)

    w$stocks * (exp(r_sp500) - 1) +
      w$bonds * (exp(r_bonds) - 1) +
      w$gold * (exp(r_gold) - 1) +
      w$btc * (exp(r_btc) - 1) -
      (w$gold * FEE_GLD + w$btc * FEE_IBIT) / 252
  }

# add_fund_return(): adds a SELL, a HOLD and a BUY column, then pivot_longer() stacks them
# into one choice column and one fund_ret column (three rows per day)
add_fund_return <-
  function(data) {
    data %>%
      mutate(SELL = fund_return(r_sp500, r_bonds, r_gold, r_btc, "SELL"),
             HOLD = fund_return(r_sp500, r_bonds, r_gold, r_btc, "HOLD"),
             BUY = fund_return(r_sp500, r_bonds, r_gold, r_btc, "BUY")) %>%
      pivot_longer(cols = c(SELL, HOLD, BUY), names_to = "choice", values_to = "fund_ret")
  }

fund_tbl <-
  returns %>%
  filter(era != "live_nov2026") %>%
  add_fund_return() %>%
  select(date, crash_day, choice, fund_ret)

## 6.2 Growth, volatility and drawdown for each choice ----
# cagr = average growth per year; volatility = yearly volatility; drawdown = fall from the previous peak.

# cumprod(1 + r) grows $1 day by day. cummax() is the highest value so far, so
# wealth / cummax(wealth) - 1 is how far the fund is below its previous peak.
# arrange(.by_group = TRUE) sorts by date inside each choice; ungroup() removes the grouping.
fund_path <-
  fund_tbl %>%
  group_by(choice) %>%
  arrange(date, .by_group = TRUE) %>%
  mutate(wealth = cumprod(1 + fund_ret),
         drawdown = wealth / cummax(wealth) - 1) %>%
  ungroup()

# One row per choice. fund_ret[crash_day] keeps crash days only.
# last() takes the final value: last(wealth)^(252 / n()) - 1 turns total growth into a yearly
# rate. match() puts the rows back in SELL, HOLD, BUY order.
choice_stats <-
  fund_path %>%
  group_by(choice) %>%
  summarise(crash_day_avg = mean(fund_ret[crash_day]),
            worst_day = min(fund_ret),
            worst_drawdown = min(drawdown),
            cagr = last(wealth)^(252 / n()) - 1,
            volatility = sd(fund_ret) * sqrt(252),
            .groups = "drop") %>%
  mutate(extra_drop_pp = (worst_drawdown - worst_drawdown[choice == "SELL"]) * 100,
         breaks_limit = extra_drop_pp < -RULE_SAFETY_PP) %>%
  arrange(match(choice, CHOICES$choice))

choice_stats

# How to read: extra_drop_pp = how much deeper the worst drawdown is than SELL's (SELL is always 0);
# breaks_limit = TRUE if it is more than 1.0 pp deeper. cagr / volatility = growth per unit of volatility.

# Chart: how much deeper each choice's worst drawdown is than SELL's, against the 1.0 pp limit.
# annotate() writes one piece of text on the chart (the limit label).
choice_stats %>%
  mutate(extra_deeper = (worst_drawdown[choice == "SELL"] - worst_drawdown) * 100,
         choice = factor(choice, levels = CHOICES$choice)) %>%
  ggplot(aes(x = choice, y = extra_deeper, fill = breaks_limit)) +
  geom_col(width = 0.6) +
  geom_hline(yintercept = RULE_SAFETY_PP, linetype = "dashed", colour = "#B02A2A") +
  annotate("text", x = 0.6, y = RULE_SAFETY_PP, label = "1.0 pp limit",
           colour = "#B02A2A", hjust = 0, vjust = -0.5) +
  geom_text(aes(label = sprintf("%.2f pp", extra_deeper)), vjust = -0.4) +
  scale_fill_manual(values = c(`FALSE` = "#2370CD", `TRUE` = "#B02A2A"),
                    labels = c(`FALSE` = "Inside the limit", `TRUE` = "Breaks the limit")) +
  labs(title = "Check 4: how much deeper is the worst fall than SELL's?",
       subtitle = "Worst drop from a high, 2018 to Oct 2026, compared with SELL (0% Bitcoin)",
       x = NULL, y = "Percentage points deeper than SELL", fill = NULL)

## 6.3 10,000 simulated outcomes to the 29 January 2027 meeting ----

# one_path(daily, horizon): one simulated outcome, built from random 20-day blocks of past daily returns.
#   sample() picks random start days (replace = TRUE allows the same block twice);
#     ceiling() rounds up, so ceiling(61 / 20) = 4 blocks are enough to cover 61 days
#   length() counts the items in a vector, so length(daily) is the number of days of data
#   map() cuts out each 20-day block, unlist() joins them into one vector, and
#     [1:horizon] trims it to 61 days
#   prod() multiplies the numbers together, so prod(1 + path) - 1 is the total return
one_path <-
  function(daily, horizon = HORIZON) {
    starts <- sample(1:(length(daily) - BLOCK_LEN + 1),
                     size = ceiling(horizon / BLOCK_LEN), replace = TRUE)
    path <- unlist(map(starts, ~ daily[.x:(.x + BLOCK_LEN - 1)]))[1:horizon]
    prod(1 + path) - 1
  }

# simulate_choice(ch, horizon): 10,000 simulated total returns for one choice.
#   pull() takes one column out as a plain vector; replicate() runs one_path() 10,000 times
#   set.seed(221) at the start gives every choice the same random blocks, so only the
#     weights differ
simulate_choice <-
  function(ch, horizon = HORIZON) {
    set.seed(221)

    daily <-
      fund_tbl %>%
      filter(choice == ch) %>%
      pull(fund_ret)

    replicate(N_PATHS, one_path(daily, horizon))
  }

# map_dfr() runs simulate_choice() for each choice and stacks the results into one long table
sim_paths <-
  CHOICES$choice %>%
  map_dfr(~ tibble(choice = .x, total = simulate_choice(.x)))

sim_results <-
  sim_paths %>%
  group_by(choice) %>%
  summarise(worst_5pc = quantile(total, 0.05),
            middle = quantile(total, 0.50),
            best_5pc = quantile(total, 0.95)) %>%
  arrange(match(choice, CHOICES$choice))

sim_results

# How to read: worst_5pc = the worst 5% of outcomes over the 61 days (closer to 0 = safer);
# middle = the middle (median) outcome; best_5pc = the best 5% of outcomes.

# Chart: each choice's simulated 61-day outcome: worst 5%, middle and best 5%.
# if_else(test, yes, no) picks yes where the test is TRUE: labels go below bars that point
# down and above bars that point up.
sim_results %>%
  pivot_longer(cols = c(worst_5pc, middle, best_5pc), names_to = "outcome", values_to = "total") %>%
  mutate(choice = factor(choice, levels = CHOICES$choice),
         outcome = recode(outcome,
                          worst_5pc = "Bad luck (worst 5%)",
                          middle = "Typical (middle)",
                          best_5pc = "Good luck (best 5%)"),
         outcome = factor(outcome, levels = c("Bad luck (worst 5%)", "Typical (middle)",
                                              "Good luck (best 5%)"))) %>%
  ggplot(aes(x = outcome, y = total, fill = choice)) +
  geom_col(position = position_dodge(width = 0.8), width = 0.75) +
  geom_hline(yintercept = 0) +
  geom_text(aes(label = percent(total, accuracy = 0.1),
                vjust = if_else(total < 0, 1.4, -0.4)),
            position = position_dodge(width = 0.8), size = 3.2) +
  scale_y_continuous(labels = percent) +
  scale_fill_manual(values = choice_cols) +
  labs(title = "Check 4: what could happen to the fund before the meeting?",
       subtitle = "Total fund change over 61 trading days to 29 Jan 2027, from 10,000 simulated futures",
       x = NULL, y = "Total fund change", fill = NULL)

## 6.4 November 2026 reality check ----
# Simulates a November-length period from the data up to October 2026, then checks where the actual November 2026 result landed.

live_tbl <-
  returns %>%
  filter(era == "live_nov2026")

nov_tbl <-
  live_tbl %>%
  add_fund_return() %>%
  group_by(choice) %>%
  summarise(nov_actual = prod(1 + fund_ret) - 1)

# left_join() puts the actual November 2026 result next to each choice's simulated range
live_check <-
  CHOICES$choice %>%
  map_dfr(~ tibble(choice = .x, total = simulate_choice(.x, nrow(live_tbl)))) %>%
  group_by(choice) %>%
  summarise(worst_5pc = quantile(total, 0.05), best_5pc = quantile(total, 0.95)) %>%
  left_join(nov_tbl, by = "choice") %>%
  mutate(inside_90pc = nov_actual >= worst_5pc & nov_actual <= best_5pc) %>%
  arrange(match(choice, CHOICES$choice))

live_check

# How to read: inside_90pc = TRUE means the actual November 2026 result landed inside the simulated 90% range.


# Block 7: Automatic verdict (Proposal 2.2) ---------------------------------------
# Rules, checked in order:
#   BUY  if Checks 1 and 2 pass in both periods AND BUY is no worse than HOLD on crash days
#   SELL if Check 2 fails in 2023-26 AND HOLD's worst drawdown is more than 1.0 pp deeper than SELL's
#   HOLD otherwise
# The proposal only says "Check 2 fails"; the script uses the test data (2023-26), the most recent data.

# stat(ch, col): reads one number from choice_stats, e.g. stat("HOLD", "worst_drawdown").
#   [[col]] picks the column by name and [choice_stats$choice == ch] picks the row.
stat <-
  function(ch, col) choice_stats[[col]][choice_stats$choice == ch]

buy_no_worse <- stat("BUY", "crash_day_avg") >= stat("HOLD", "crash_day_avg")
hold_too_deep <- stat("HOLD", "extra_drop_pp") < -RULE_SAFETY_PP

decision_tbl <-
  tibble(
    check = c("Check 1, 2018-22", "Check 1, 2023-26",
              "Check 2, 2018-22", "Check 2, 2023-26",
              "Check 3, timing",
              "Check 4, BUY no worse than HOLD on crash days",
              "Check 4, HOLD within 1.0 pp of SELL"),
    pass = c(check1_train$pass, check1_test$pass,
             check2_train$pass, check2_test$pass,
             check3_pass, buy_no_worse, !hold_too_deep)
  )

decision_tbl

# case_when() checks the rules in order and the first TRUE one wins; TRUE ~ catches everything else
final_action <-
  case_when(
    check1_train$pass & check1_test$pass &
      check2_train$pass & check2_test$pass & buy_no_worse ~ "BUY (6% Bitcoin)",
    !check2_test$pass & hold_too_deep ~ "SELL (0% Bitcoin)",
    TRUE ~ "HOLD (4% Bitcoin)"
  )

# format() writes the date out as text, e.g. "29 January 2027"
meeting_txt <- format(MEETING_DATE, "%d %B %Y")

timing <-
  if_else(check3_pass,
          "Time the trade in February 2027 using the model's daily signal.",
          paste0("Trade on the ", meeting_txt, " meeting date; do not try to time the dip."))

final_action
timing


# Block 8: Memo, EIR and saved results --------------------------------------------

## 8.1 Every number the memo quotes (Proposal 8) ----

btc_sp <- check1_test$cor_table$pearson[2]
btc_gold <- check1_test$cor_table$pearson[1]
extra_pp <- stat("HOLD", "extra_drop_pp")

hold_sim <-
  sim_results %>%
  filter(choice == "HOLD")

sell_sim <-
  sim_results %>%
  filter(choice == "SELL")

# as.numeric() turns TRUE/FALSE into 1/0 so it fits in the number column
memo_numbers <-
  tribble(
    ~item,                                  ~value,
    "corr(Bitcoin, S&P 500), 2023-26",      btc_sp,
    "corr(Bitcoin, gold), 2023-26",         btc_gold,
    "Gap 95% CI low",                       unname(check1_test$gap_ci[1]),
    "Gap 95% CI high",                      unname(check1_test$gap_ci[2]),
    "Bitcoin crash beta, 2023-26",          check2_test$betas$crash_beta[1],
    "Gold crash beta, 2023-26",             check2_test$betas$crash_beta[2],
    "Bitcoin crash-day average, 2023-26",   check2_test$averages$crash_mean[1],
    "Gold crash-day average, 2023-26",      check2_test$averages$crash_mean[2],
    "ARIMAX error vs zero guess",           check3$rmse_ratio,
    "Diebold-Mariano p-value",              check3$dm_p,
    "Share inside 95% band",                check3$inside_95pc,
    "HOLD crash-day average",               stat("HOLD", "crash_day_avg"),
    "SELL crash-day average",               stat("SELL", "crash_day_avg"),
    "BUY crash-day average",                stat("BUY",  "crash_day_avg"),
    "HOLD extra worst drop vs SELL (pp)",   extra_pp,
    "HOLD 3-month worst 5%",                hold_sim$worst_5pc,
    "HOLD 3-month best 5%",                 hold_sim$best_5pc,
    "SELL 3-month worst 5%",                sell_sim$worst_5pc,
    "SELL 3-month best 5%",                 sell_sim$best_5pc,
    "corr(Bitcoin, S&P 500) 95% CI low",    check1_test$sp_ci[1],
    "corr(Bitcoin, S&P 500) 95% CI high",   check1_test$sp_ci[2],
    "Checks 1 & 2 pass in both eras",       as.numeric(check1_train$pass & check1_test$pass & check2_train$pass & check2_test$pass),
    "Share inside 80% band",                check3$inside_80pc,
    "SELL worst drop",                      stat("SELL", "worst_drawdown"),
    "HOLD worst drop",                      stat("HOLD", "worst_drawdown"),
    "BUY worst drop",                       stat("BUY",  "worst_drawdown"),
    "BUY extra worst drop vs SELL (pp)",    stat("BUY",  "extra_drop_pp"),
    "HOLD 3-month middle",                  hold_sim$middle
  )

memo_numbers
write_csv(memo_numbers, "memo_master_numbers.csv")

## 8.2 The memo, 300 words at most (Proposal 9) ----

# pct() writes a number as a % with a proper minus sign, e.g. -0.0398 becomes "−3.98%".
# day() gives the day of the month; paste() joins text with a space between the parts,
#   so memo_date reads like the slides, e.g. "11 December 2026".
# glue() fills each {...} with the result of the R code inside it; abs() drops the minus sign.
pct <-
  function(x, acc) percent(x, accuracy = acc, style_negative = "minus")

memo_date <- paste(day(today()), format(today(), "%B %Y"))

memo <-
  glue(
"To: Investment Committee, {CLIENT}  |  From: CDAR Capstone Team  |  Date: {memo_date}
Recommendation: {final_action} at the {meeting_txt} meeting. {timing}
Why we looked: the committee disagrees on whether our 4% Bitcoin stake protects the fund in a crash the way our 8% gold does.
What the data shows (US trading days, January 2018 to October 2026): on ordinary days in 2023-26, Bitcoin moved more with {if_else(btc_sp > btc_gold, 'US stocks than with gold', 'gold than with US stocks')} (correlation with the S&P 500 {round(btc_sp, 2)}, with gold {round(btc_gold, 2)}). On the worst 5% of stock-market days, Bitcoin averaged {pct(check2_test$averages$crash_mean[1], 0.01)} a day against gold's {pct(check2_test$averages$crash_mean[2], 0.01)}. Forecasts from yesterday's markets had an error {round(check3$rmse_ratio, 3)} times that of assuming no change (Diebold-Mariano p = {round(check3$dm_p, 3)}). {if_else(check2_train$pass == check2_test$pass & check1_train$pass == check1_test$pass, 'These patterns held on the unseen 2023-26 data.', 'These patterns shifted between 2018-22 and 2023-26, so BUY is ruled out.')} {if_else(!check2_test$pass, 'Gold remains our main crash shield.', '')}
Impact on the fund: on crash days the HOLD mix returned {pct(stat('HOLD', 'crash_day_avg'), 0.01)} a day against {pct(stat('SELL', 'crash_day_avg'), 0.01)} for SELL. Holding 4% Bitcoin made the worst historical drop {abs(round(extra_pp, 2))} percentage points {if_else(extra_pp < 0, 'deeper', 'shallower')} than selling it (limit: 1.0).
Outlook to {meeting_txt}: in 90 of 100 simulated paths the fund moved between {pct(hold_sim$worst_5pc, 0.1)} and {pct(hold_sim$best_5pc, 0.1)} under HOLD, and between {pct(sell_sim$worst_5pc, 0.1)} and {pct(sell_sim$best_5pc, 0.1)} under SELL.
Limits and next step: past patterns are not guarantees, and this is coursework, not financial advice. Confirm the 1.0-point limit (maximum tolerance), then vote on {meeting_txt}.")

memo

# str_count(memo, "\\S+") counts runs of non-space characters = the word count (must be 300 or fewer).
# write_lines() (from readr) saves the text as a file and keeps the "−" signs.
str_count(memo, "\\S+")
write_lines(memo, "client_memo.txt")

## 8.3 EIR executive summary ----

eir <-
  glue(
"EVIDENCE. In 2023-26 Bitcoin's correlation with the S&P 500 was {round(btc_sp, 2)} and with gold {round(btc_gold, 2)}. Its crash beta was {round(check2_test$betas$crash_beta[1], 2)} against gold's {round(check2_test$betas$crash_beta[2], 2)}. Forecast error was {round(check3$rmse_ratio, 3)} times the zero guess. HOLD's worst drop was {abs(round(extra_pp, 2))} pp {if_else(extra_pp < 0, 'deeper', 'shallower')} than SELL's.
INTERPRETATION. With the rules fixed before the data, the four checks point to {final_action}. Limits: nine years of Bitcoin history, few crash days in the test years, and crisis windows that share their dates with other news.
RECOMMENDATION. {final_action}. {timing} Owner: the Chief Investment Officer. Revisit at the next committee meeting with the November 2026 check.")

eir
writeLines(eir, "eir_summary.txt")

# One line per check for the slides
takeaways <-
  tibble(
    check = c("1. Normal days", "2. Crash days", "3. Market timing", "4. Portfolio impact"),
    evidence = c(
      glue("corr(BTC,S&P) {round(btc_sp, 2)} vs corr(BTC,Gold) {round(btc_gold, 2)}; gap 95% CI [{round(check1_test$gap_ci[1], 2)}, {round(check1_test$gap_ci[2], 2)}]"),
      glue("Crash beta BTC {round(check2_test$betas$crash_beta[1], 2)} vs Gold {round(check2_test$betas$crash_beta[2], 2)}; crash-day avg BTC {percent(check2_test$averages$crash_mean[1], 0.01)} vs Gold {percent(check2_test$averages$crash_mean[2], 0.01)}"),
      glue("Error ratio {round(check3$rmse_ratio, 3)}; DM p = {round(check3$dm_p, 3)}; 95% coverage {percent(check3$inside_95pc, 0.1)}"),
      glue("Worst drop SELL {percent(stat('SELL', 'worst_drawdown'), 0.1)} vs BUY {percent(stat('BUY', 'worst_drawdown'), 0.1)}; HOLD 3-month 90% range {percent(hold_sim$worst_5pc, 0.1)} to {percent(hold_sim$best_5pc, 0.1)}")
    ),
    action = c(
      if_else(check1_test$pass, "Bitcoin spreads risk like gold", "Do not treat Bitcoin as a gold-like diversifier"),
      if_else(check2_test$pass, "Bitcoin held up on crash days", "Keep gold as the fund's main crash shield"),
      if_else(check3_pass, "Time the trade with the model", "Do not time the market; trade on schedule"),
      final_action
    )
  )

takeaways
write_csv(takeaways, "takeaways.csv")

## 8.4 Save the results ----

# write_rds() saves the list of key results in one .rds file; read_rds() loads it back later
write_rds(list(data_audit       = data_audit,
               check1           = list(train = check1_train, test = check1_test),
               check2           = list(train = check2_train, test = check2_test),
               crisis_table     = crisis_table,
               race_leaderboard = race_leaderboard,
               check3           = check3,
               choice_stats     = choice_stats,
               sim_results      = sim_results,
               decision_tbl     = decision_tbl,
               final_action     = final_action,
               memo_numbers     = memo_numbers),
          "CDAR2026_Capstone_Northbridge_artifacts.rds")

# sessionInfo() records the R and package versions used for this run
sessionInfo()
