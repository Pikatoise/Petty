using System.Collections.Frozen;

namespace Petty.Server.Domain.Accounts;

public static class PetProfileRules
{
    // IDs only: the server neither builds nor loads Desktop artwork.
    public static readonly FrozenSet<string> SupportedAssets = new[]
    {
        "british-shorthair-blue", "british-shorthair-blue-white", "british-shorthair-cream",
        "british-shorthair-silver-tabby", "british-shorthair-brown-spotted",
        "maine-coon-brown-tabby", "maine-coon-red-tabby-white", "maine-coon-black-smoke",
        "maine-coon-silver-classic", "maine-coon-tortoiseshell",
        "siamese-seal-point", "siamese-blue-point", "siamese-chocolate-point", "siamese-lilac-point", "siamese-lynx-point",
        "persian-white", "persian-cream", "persian-red-white", "persian-black-white", "persian-shaded-silver",
        "cardigan-corgi-red-white", "cardigan-corgi-sable-white", "cardigan-corgi-black-tricolor",
        "cardigan-corgi-blue-merle", "cardigan-corgi-brindle-white",
        "dachshund-red", "dachshund-black-tan", "dachshund-chocolate-tan", "dachshund-silver-dapple", "dachshund-brindle",
        "border-collie-black-white", "border-collie-red-white", "border-collie-blue-merle", "border-collie-red-merle", "border-collie-tricolor",
        "siberian-husky-black-white", "siberian-husky-gray-white", "siberian-husky-red-white", "siberian-husky-agouti", "siberian-husky-piebald",
        "ragdoll-seal-point", "ragdoll-blue-point", "ragdoll-chocolate-point", "ragdoll-lilac-point", "ragdoll-cream-lynx",
        "exotic-white", "exotic-cream", "exotic-red-white", "exotic-black-white", "exotic-shaded-silver",
        "devon-rex-seal-point", "devon-rex-blue-point", "devon-rex-chocolate-point", "devon-rex-lilac-point", "devon-rex-lynx-point",
        "abyssinian-ruddy", "abyssinian-sorrel", "abyssinian-blue", "abyssinian-fawn", "abyssinian-silver",
        "siberian-brown-tabby", "siberian-red-tabby-white", "siberian-black-smoke", "siberian-silver-classic", "siberian-tortoiseshell",
        "american-shorthair-silver-tabby", "american-shorthair-blue-white", "american-shorthair-cream", "american-shorthair-blue", "american-shorthair-brown-spotted",
        "russian-blue-blue", "russian-blue-light-blue", "russian-blue-slate-blue", "russian-blue-silver-blue", "russian-blue-deep-blue",
        "french-bulldog-fawn", "french-bulldog-brindle", "french-bulldog-pied", "french-bulldog-cream", "french-bulldog-fawn-white",
        "labrador-retriever-black", "labrador-retriever-yellow", "labrador-retriever-chocolate", "labrador-retriever-fox-red", "labrador-retriever-pale-yellow",
        "golden-retriever-golden", "golden-retriever-light-golden", "golden-retriever-dark-golden", "golden-retriever-cream", "golden-retriever-red-golden",
        "german-shepherd-black-tan", "german-shepherd-black-red", "german-shepherd-sable", "german-shepherd-black", "german-shepherd-bi-color",
        "poodle-white", "poodle-black", "poodle-apricot", "poodle-silver", "poodle-brown",
        "beagle-tricolor", "beagle-lemon-white", "beagle-red-white", "beagle-tan-white", "beagle-chocolate-tricolor",
        "rottweiler-black-mahogany", "rottweiler-black-rust", "rottweiler-black-tan", "rottweiler-deep-mahogany", "rottweiler-warm-rust",
        "german-shorthaired-pointer-liver-roan", "german-shorthaired-pointer-liver-white", "german-shorthaired-pointer-liver", "german-shorthaired-pointer-black-roan", "german-shorthaired-pointer-black-white",
        "bulldog-red-white", "bulldog-brindle-white", "bulldog-fawn", "bulldog-white", "bulldog-fawn-mask",
    }.ToFrozenSet(StringComparer.Ordinal);

    public static bool IsValidName(string name) => name.Length is >= 1 and <= 24 && !name.Any(char.IsControl);
}
