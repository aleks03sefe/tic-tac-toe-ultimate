var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

string[] grid = new string[9];
int[] winCondition = { 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 3, 6, 1, 4, 7, 2, 5, 8, 0, 4, 8, 6, 4, 2 };
string? winner = null;
int turns = 0;


app.MapPost("/first/{goesfirst:int}", (int goesFirst) =>
{
    if (goesFirst != 0 && goesFirst != 1) return Results.BadRequest();
    if (grid.Any(c => c != null)) return Results.Conflict();


    turns = goesFirst;
    return Results.Ok();
});

app.MapPost("api/click/{cell:int}", (int cell) =>
{

    if (cell < 0 || cell > 8) return Results.BadRequest();

    string symbol = turns % 2 == 0 ? "X" : "O";
    string nextSymbol = turns % 2 == 0 ? "O" : "X";

    if (grid[cell] != null || winner != null)
    {
        return Results.Json(new { symbol = grid[cell], winner, nextSymbol = symbol });
    }

    grid[cell] = symbol;

    for (int i = 0; i < winCondition.Length; i += 3)
    {
        if (grid[winCondition[i]] == symbol && grid[winCondition[i + 1]] == symbol && grid[winCondition[i + 2]] == symbol)
        {
            winner = symbol;
            Console.WriteLine($"{symbol} wins!");
            break;
        }

    }

    turns++;

    Console.WriteLine($"Cell clicked: {cell}, symbol: {symbol}, nextSymbol: {nextSymbol} ");
    return Results.Json(new { symbol, winner, nextSymbol });
});

app.MapPost("/api/reset", () =>
{
    Array.Clear(grid);
    turns = 0;
    winner = null;
    return Results.Ok();
});

app.Run();