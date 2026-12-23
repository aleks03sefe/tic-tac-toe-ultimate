var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

string[] grid = new string[9];
int[] winCondition = { 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 3, 6, 1, 4, 7, 2, 5, 8, 0, 4, 8, 6, 4, 2 };
string? winner = null;
string current = "X";

int? battleCell = null;

void CheckWinner(string symbol)
{
    for (int i = 0; i < winCondition.Length; i += 3)
    {
        if (grid[winCondition[i]] == symbol && grid[winCondition[i + 1]] == symbol && grid[winCondition[i + 2]] == symbol)
        {
            winner = symbol;
            break;
        }
    }
}

app.MapPost("/api/first/{player}", (string player) =>
{
    if (player != "X" && player != "O") return Results.BadRequest();
    if (grid.Any(c => c != null)) return Results.Conflict();
    current = player;

    return Results.Json(new { next = current });
});

app.MapPost("api/click/{cell:int}", (int cell) =>
{

    if (cell < 0 || cell > 8) return Results.BadRequest();

    if (grid[cell] == current || winner != null)
    {
        return Results.Json(new { symbol = grid[cell], winner, next = current, battle = false });
    }

    if (grid[cell] != null)
{
    battleCell = cell;
    return Results.Json(new { symbol = grid[cell], winner, next = current, battle = true, attacker = current });
}

    string symbol = current;
    grid[cell] = symbol;

    CheckWinner(symbol);

    current = current == "X" ? "O" : "X";

    Console.WriteLine($"Cell clicked: {cell}, symbol: {symbol},  ");
    return Results.Json(new { symbol, winner, next = current });
});

app.MapPost("/api/reset", () =>
{
    Array.Clear(grid);
    current = "X";
    winner = null;
    return Results.Ok();
    battleCell = null;
});


app.MapPost("/api/claim/{cell:int}/{symbol}", (int cell, string symbol) =>
{
    if (symbol != "X" && symbol != "O") return Results.BadRequest();
    if (battleCell != cell) return Results.Conflict();

    grid[cell] = symbol;
    battleCell = null;
    CheckWinner(symbol);
    current = current == "X" ? "O" : "X"; // the battle used up the turn

    return Results.Json(new { winner, next = current });
});

app.Run();