import storage from "../storage";

var firstRating = {};

/*
Return a list of changes, based on accountId.
Each change include the change details, 'rates' and 'secondDegree' for each Transactions based on
previous changes (which is why it's called a chain).
FirstRating is filled at each first new rate to complete before first rate transaction.
 */
function getChangeChain(accountId) {
  return new Promise((resolve, reject) => {
    var chain = [];
    var lastItem = {};
    var changes = [];

    storage.connectIndexedDB().then((connection) => {
      var index = connection
        .transaction("changes")
        .objectStore("changes")
        .index("account");

      var keyRange = IDBKeyRange.only(accountId);
      let cursor = index.openCursor(keyRange);

      cursor.onsuccess = function (event) {
        var cursor = event.target.result;
        if (cursor) {
          let change = event.target.result.value;
          // We calculate exchange_rate which is no longer provided by API
          // change.date = stringToDate(change.date);
          change.exchange_rate =
            parseFloat(change.new_amount) / parseFloat(change.local_amount);
          changes.push(change);
          cursor.continue();
        } else {
          changes = changes.sort((a, b) => {
            return a.date > b.date ? 1 : -1;
          });

          for (var i in changes) {
            var item = Object.assign(
              {},
              {
                id: changes[i].id,
                account: changes[i].account,
                name: changes[i].name,
                location: changes[i].location,
                person: changes[i].person,
                local_amount: changes[i].local_amount,
                local_currency: changes[i].local_currency,
                new_amount: changes[i].new_amount,
                new_currency: changes[i].new_currency,
                date: changes[i].date,
                rates: Object.assign({}, lastItem.rates),
                secondDegree: Object.assign({}, lastItem.secondDegree),
              },
            );

            // GENERATE FIRST RATING
            // If first time using this localCurrency
            if (item.rates[changes[i]["local_currency"]] === undefined) {
              firstRating[changes[i]["local_currency"]] = {};
            }
            if (
              firstRating[changes[i]["local_currency"]][
                changes[i]["new_currency"]
              ] === undefined
            ) {
              firstRating[changes[i]["local_currency"]][
                changes[i]["new_currency"]
              ] = changes[i]["exchange_rate"];
            }

            // If first time using this new Currency
            if (item.rates[changes[i]["new_currency"]] === undefined) {
              firstRating[changes[i]["new_currency"]] = {};
            }
            if (
              firstRating[changes[i]["new_currency"]][
                changes[i]["local_currency"]
              ] === undefined
            ) {
              firstRating[changes[i]["new_currency"]][
                changes[i]["local_currency"]
              ] = 1 / changes[i]["exchange_rate"];
            }

            // GENERERATE CHAIN ITEM
            item.rates[changes[i]["local_currency"]] = Object.assign(
              {},
              item.rates[changes[i]["local_currency"]],
            );
            item.rates[changes[i]["local_currency"]][
              changes[i]["new_currency"]
            ] = changes[i]["exchange_rate"];

            item.rates[changes[i]["new_currency"]] = Object.assign(
              {},
              item.rates[changes[i]["new_currency"]],
            );
            item.rates[changes[i]["new_currency"]][
              changes[i]["local_currency"]
            ] = 1 / changes[i]["exchange_rate"];

            // CALCULATE CROSS REFERENCE RATE WITH MULTI CURRENCY VALUES
            //
            // console.log('rates');
            // console.log(JSON.stringify(item.rates));
            // We take
            //
            // Algo:
            //  1 -> 2 -> 3
            //    x    y
            //  1 is changes[i]['local_currency']
            //  2 is changes[i]['new_currency']
            //  x is exchange rate between 1 and 2
            //  we need to calculate y and save it as 1 -> 3
            Object.keys(item.rates[changes[i]["local_currency"]]).forEach(
              (key) => {
                const value = item.rates[changes[i]["local_currency"]][key];
                if (key !== changes[i]["new_currency"]) {
                  item.rates[key];

                  // We need to update secondDegree with this new value
                  if (item.secondDegree[key] === undefined) {
                    item.secondDegree[key] = {};
                  }
                  item.secondDegree[key][changes[i]["new_currency"]] =
                    changes[i]["exchange_rate"] / value;

                  if (
                    item.secondDegree[changes[i]["new_currency"]] === undefined
                  ) {
                    item.secondDegree[changes[i]["new_currency"]] = {};
                  }
                  item.secondDegree[changes[i]["new_currency"]][key] =
                    1 / (changes[i]["exchange_rate"] / value);

                  // We also need to update firstRate with this new value
                  if (firstRating[key] === undefined) {
                    firstRating[key] = {};
                  }
                  if (
                    firstRating[key][changes[i]["new_currency"]] === undefined
                  ) {
                    firstRating[key][changes[i]["new_currency"]] =
                      changes[i]["exchange_rate"] / value;
                  }

                  if (firstRating[changes[i]["new_currency"]] === undefined) {
                    firstRating[changes[i]["new_currency"]] = {};
                  }
                  if (
                    firstRating[changes[i]["new_currency"]][key] === undefined
                  ) {
                    firstRating[changes[i]["new_currency"]][key] =
                      1 / (changes[i]["exchange_rate"] / value);
                  }
                }
              },
            );

            chain.push(item);
            lastItem = item;
          }

          chain = chain.sort((a, b) => {
            return a.date < b.date ? 1 : -1;
          });

          resolve(chain);
        }
      };
    });
  });
}

// Rate of one change: units of new_currency received per 1 unit of local_currency given
const changeRate = (c) =>
  +c.local_amount ? +c.new_amount / +c.local_amount : null;

/*
Summary of changes between currencies x and a (objects with id), read from the data.
Primary direction = the one with most changes (x -> a wins ties); changes in the
other direction are excluded from totals (not netted), as are changes not between x and a.
Returns { from, to, gave, received, rate, items } where rate = received / gave.
*/
function summarizeChanges(list, x, a) {
  const dir = (c) =>
    c.local_currency.id == x.id && c.new_currency.id == a.id
      ? "xa"
      : c.local_currency.id == a.id && c.new_currency.id == x.id
        ? "ax"
        : null;
  const xa = list.filter((c) => dir(c) === "xa");
  const ax = list.filter((c) => dir(c) === "ax");
  const forward = xa.length >= ax.length;
  const items = forward ? xa : ax;
  const gave = items.reduce((t, c) => t + +c.local_amount, 0);
  const received = items.reduce((t, c) => t + +c.new_amount, 0);
  return {
    from: forward ? x : a,
    to: forward ? a : x,
    gave,
    received,
    rate: gave ? received / gave : null,
    items,
  };
}

/*
Sum changes (items with Date `date`, local_amount, new_amount) per bucket: day,
or week (Monday start) when range > 90 days, or month when range > 365 days.
Returns [{ date: bucket start, gave, received, count }] sorted by date.
*/
function bucketChanges(items) {
  if (!items || !items.length) {
    return [];
  }
  const t = items.map((c) => +c.date);
  const days = (Math.max(...t) - Math.min(...t)) / 864e5;
  const start = (d) => {
    const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (days > 365) {
      r.setDate(1);
    } else if (days > 90) {
      r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
    }
    return r;
  };
  const map = {};
  items.forEach((c) => {
    const d = start(c.date);
    const b = (map[+d] = map[+d] || {
      date: d,
      gave: 0,
      received: 0,
      count: 0,
    });
    b.gave += +c.local_amount;
    b.received += +c.new_amount;
    b.count++;
  });
  return Object.values(map).sort((a, b) => a.date - b.date);
}

export {
  firstRating,
  getChangeChain,
  changeRate,
  summarizeChanges,
  bucketChanges,
};
