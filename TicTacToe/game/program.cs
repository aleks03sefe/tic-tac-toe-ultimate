using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

var games = new ConcurrentDictionary<string, Game>();

// find this browser's game, or make a new one
Game GetGame(HttpContext ctx)
{
    var id = ctx.Request.Cookies["gameId"];
    if (id == null)
    {
        id = Guid.NewGuid().ToString();
        ctx.Response.Cookies.Append("gameId", id);
    }
    return games.GetOrAdd(id, _ => new Game());
}

app.MapPost("/api/first/{player}", (string player, HttpContext ctx) =>
{
    var game = GetGame(ctx);
    if (player != "X" && player != "O")
        return Results.BadRequest();
    if (game.Grid.Any(c => c != null))
        return Results.Conflict();

    game.Current = player;
    return Results.Json(new { next = game.Current });
});

app.MapPost("/api/click/{cell:int}", (int cell, HttpContext ctx) =>
{
    var game = GetGame(ctx);
    if (cell < 0 || cell > 8)
        return Results.BadRequest();

    // nothing happens during a battle, after a win, or on your own square
    if (game.BattleCell != null || game.Winner != null || game.Grid[cell] == game.Current)
        return Results.Json(new { symbol = game.Grid[cell], winner = game.Winner, next = game.Current, battle = false });

    if (game.Grid[cell] != null)
    {
        game.BattleCell = cell;
        return Results.Json(new { symbol = game.Grid[cell], winner = game.Winner, next = game.Current, battle = true, attacker = game.Current });
    }

    string symbol = game.Current;
    game.Grid[cell] = symbol;
    game.CheckWinner(symbol);
    game.Current = symbol == "X" ? "O" : "X";

    return Results.Json(new { symbol, winner = game.Winner, next = game.Current });
});

app.MapPost("/api/claim/{cell:int}/{symbol}", (int cell, string symbol, HttpContext ctx) =>
{
    var game = GetGame(ctx);
    if (symbol != "X" && symbol != "O")
        return Results.BadRequest();
    if (game.BattleCell != cell)
        return Results.Conflict();

    game.Grid[cell] = symbol;
    game.BattleCell = null;
    game.CheckWinner(symbol);
    game.Current = symbol == "X" ? "O" : "X"; // loser places next

    return Results.Json(new { winner = game.Winner, next = game.Current });
});

app.MapPost("/api/reset", (HttpContext ctx) =>
{
    var game = GetGame(ctx);
    Array.Clear(game.Grid);
    game.Current = "X";
    game.Winner = null;
    game.BattleCell = null;
    return Results.Ok();
});

app.Run();

// everything that belongs to one game (classes go at the bottom)
class Game
{
    static readonly int[] Lines = { 0, 1, 2, 3, 4, 5, 6, 7, 8, 0, 3, 6, 1, 4, 7, 2, 5, 8, 0, 4, 8, 6, 4, 2 };

    public string?[] Grid = new string?[9];
    public string Current = "X";
    public string? Winner;
    public int? BattleCell;

    public void CheckWinner(string symbol)
    {
        for (int i = 0; i < Lines.Length; i += 3)
        {
            if (Grid[Lines[i]] == symbol && Grid[Lines[i + 1]] == symbol && Grid[Lines[i + 2]] == symbol)
                Winner = symbol;
        }
    }
}