export default async function handler(req, res) {

  const home = req.query.home;
  const away = req.query.away;

  try {

    // 🔐 👉 PEGA TU API AQUÍ (AllSports)
    const ALLSPORTS_API_KEY = "1ce56303d8f3d67c7bfaa483e2341a9e3988c5cd2f37ac8ecaa4b804e9c5c892";

    // 🔐 👉 PEGA TU API AQUÍ (Odds)
    const ODDS_API_KEY = "257a588224fe47fa3b92fd1602e9f911";

    // 🔥 DATOS PARTIDOS
    const fixturesRes = await fetch(
      `https://apiv2.allsportsapi.com/football/?met=Fixtures&APIkey=${ALLSPORTS_API_KEY}&from=2024-01-01&to=2026-12-31`
    );

    const fixturesData = await fixturesRes.json();

    const match = fixturesData.result?.find(m =>
      m.event_home_team.toLowerCase().includes(home.toLowerCase()) &&
      m.event_away_team.toLowerCase().includes(away.toLowerCase())
    );

    if (!match) {
      return res.status(400).json({ error: "Partido no encontrado" });
    }

    const homeGoals = parseFloat(match.event_final_result?.split("-")[0]) || 1;
    const awayGoals = parseFloat(match.event_final_result?.split("-")[1]) || 1;

    const homeXG = homeGoals + Math.random() * 0.3;
    const awayXG = awayGoals + Math.random() * 0.3;

    function poisson(lambda, k) {
      return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
    }

    function factorial(n) {
      return n ? n * factorial(n - 1) : 1;
    }

    let overProb = 0;
    for (let i = 0; i <= 5; i++) {
      for (let j = 0; j <= 5; j++) {
        let p = poisson(homeXG, i) * poisson(awayXG, j);
        if (i + j > 2) overProb += p;
      }
    }

    let bttsProb = 0;
    for (let i = 1; i <= 5; i++) {
      for (let j = 1; j <= 5; j++) {
        bttsProb += poisson(homeXG, i) * poisson(awayXG, j);
      }
    }

    // 🔥 CUOTAS
    const oddsRes = await fetch(
      `https://api.the-odds-api.com/v4/sports/soccer/odds/?apiKey=${ODDS_API_KEY}&regions=eu&markets=totals,btts`
    );

    const oddsData = await oddsRes.json();

    let overOdds = 1.8;
    let bttsOdds = 1.8;

    oddsData.forEach(m => {
      if (
        m.home_team.toLowerCase().includes(home.toLowerCase()) &&
        m.away_team.toLowerCase().includes(away.toLowerCase())
      ) {
        m.bookmakers.forEach(b => {
          b.markets.forEach(mark => {
            if (mark.key === "totals") {
              overOdds = mark.outcomes[0]?.price || overOdds;
            }
            if (mark.key === "btts") {
              bttsOdds = mark.outcomes[0]?.price || bttsOdds;
            }
          });
        });
      }
    });

    function edge(prob, odd) {
      return prob - (1 / odd);
    }

    const bets = [
      { market: "OVER 2.5", prob: overProb, edge: edge(overProb, overOdds) },
      { market: "BTTS", prob: bttsProb, edge: edge(bttsProb, bttsOdds) }
    ];

    const bestBets = bets.filter(b => b.edge > 0.03);

    res.status(200).json({
      homeXG,
      awayXG,
      bestBets
    });

  } catch (err) {
    res.status(500).json({ error: "Error real" });
  }
}