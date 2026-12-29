using System.Text.Json.Serialization;
using ProjectAnalyser.Api.Models;
using ProjectAnalyser.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});
builder.Services.AddSingleton<RequestAnalysisService>();
builder.Services.AddSingleton<EvidenceVerificationService>();
builder.Services.Configure<RequestAnalysisOptions>(
    builder.Configuration.GetSection("Analysis"));

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
if (allowedOrigins is null || allowedOrigins.Length == 0)
{
    throw new InvalidOperationException("Configure at least one origin in Cors:AllowedOrigins.");
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors("Frontend");

app.MapGet("/health", () => Results.Ok(new { status = "healthy" }))
    .WithName("HealthCheck");

app.MapPost("/api/analysis/analyse", HandleAnalysisRequest)
    .WithName("AnalyzeRequest");

app.Run();

IResult HandleAnalysisRequest(
    AnalysisRequest? request,
    RequestAnalysisService analysisService)
{
    if (request is null)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["request"] = ["A JSON request body is required."]
        });
    }

    var originalRequest = request.OriginalRequest;
    if (string.IsNullOrWhiteSpace(originalRequest))
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["originalRequest"] = ["Please enter the original client request."]
        });
    }

    if (originalRequest.Trim().Length < 30)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["originalRequest"] =
            [
                "Please provide at least 30 non-whitespace characters so the request can be analysed."
            ]
        });
    }

    return Results.Ok(analysisService.Analyze(originalRequest));
}
