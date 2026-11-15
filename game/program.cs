var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

string[] grid = new string[9];
int turns = 0;

app.MapPost("api/click/{cell:int}", (int cell) =>
{
    if (grid[cell] != null)
    {
        return Results.Text(grid[cell]);
    }

    string symbol = turns % 2 == 0 ? "X" : "O";
    grid[cell] = symbol;
    turns++;

    Console.WriteLine($"Cell clicked: {cell}, symbol: {symbol}");
    return Results.Text(symbol);
});

app.MapPost("/api/reset", () =>
{
    Array.Clear(grid);
    turns = 0;
    return Results.Ok();
});

app.Run();