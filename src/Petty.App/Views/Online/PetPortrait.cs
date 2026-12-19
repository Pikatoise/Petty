using System.IO;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Petty.App.Sprites;

namespace Petty.App.Views.Online;

/// <summary>Only resolve server-provided IDs through the bundled catalog. Retain one frame per appearance.</summary>
internal static class PetPortrait
{
    private static readonly Dictionary<string, SpriteVariant> Variants = SpriteAssetLocator.Discover().ToDictionary(v => v.AssetId);
    private static readonly Dictionary<string, ImageSource> Frames = [];

    public static string Breed(string? id) => id is not null && Variants.TryGetValue(id, out SpriteVariant? variant)
        ? Localization.BreedName(variant.BreedId) : string.Empty;

    public static ImageSource? Get(string? id)
    {
        if (id is null || !Variants.TryGetValue(id, out SpriteVariant? variant))
        {
            return null;
        }
        if (Frames.TryGetValue(id, out ImageSource? frame))
        {
            return frame;
        }
        try
        {
            BitmapSource source = SpriteSheetLoader.Load(variant.Directory, id).GetClip("idle")[0].Image;
            var copy = new WriteableBitmap(source);
            copy.Freeze();
            return Frames[id] = copy;
        }
        catch (Exception ex) when (ex is IOException or InvalidDataException or UnauthorizedAccessException or ArgumentException or NotSupportedException or System.Text.Json.JsonException)
        {
            return null;
        }
    }
}
