defmodule RichardBurton.Publication.IndexTest do
  @moduledoc """
  Tests for the Publication.Index module
  """

  use RichardBurton.DataCase

  alias RichardBurton.FlatPublication
  alias RichardBurton.Publication
  alias RichardBurton.Util

  @publications [
    %FlatPublication{
      authors: ["Arthur Brakel"],
      countries: ["CA"],
      original_authors: ["Cyro dos Anjos"],
      original_title: "O amanuense Belmiro",
      publishers: ["Fairleigh Dickinson University Press"],
      title: "Diary of a Civil Servant",
      year: 1986
    },
    %FlatPublication{
      authors: ["Arthur Brakel"],
      countries: ["GB"],
      original_authors: ["Cyro dos Anjos"],
      original_title: "O amanuense Belmiro",
      publishers: ["Associated University Presses"],
      title: "Diary of a Civil Servant",
      year: 1988
    },
    %FlatPublication{
      authors: ["Dorothy Scott Loos"],
      countries: ["GB", "US"],
      original_authors: ["Rachel de Queiroz"],
      original_title: "Dora Doralina",
      publishers: ["Dutton"],
      title: "Dora Doralina",
      year: 1984
    },
    %FlatPublication{
      authors: ["E. Percy Ellis"],
      countries: ["BR"],
      original_authors: ["Machado de Assis"],
      original_title: "Memórias póstumas de Brás Cubas",
      publishers: ["Instituto Nacional do Livro"],
      title: "Posthumous Reminiscences of Brás Cubas",
      year: 1955,
      sources_pt: [
        "Caldwell, Helen. Machado de Assis: The Brazilian Master. Berkeley: University of California Press, 1970.",
        "Ellis, E. Percy, trans. Posthumous Reminiscences of Brás Cubas. Rio de Janeiro: Instituto Nacional do Livro, 1955."
      ]
    },
    %FlatPublication{
      authors: ["Fred P. Ellison"],
      countries: ["US"],
      original_authors: ["Rachel de Queiroz"],
      original_title: "As três Marias",
      publishers: ["University of Texas Press"],
      title: "The Three Marias",
      year: 1963,
      sources_pt: ["Ellison, Fred P. The Three Marias. Austin: University of Texas Press, 1963."]
    },
    %FlatPublication{
      authors: ["Gregory Rabassa"],
      countries: ["US"],
      original_authors: ["Machado de Assis"],
      original_title: "Memórias póstumas de Brás Cubas",
      publishers: ["Oxford University Press"],
      title: "Posthumous Memoirs of Bras Cubas",
      year: 1997
    },
    %FlatPublication{
      authors: ["Jean Neel Karnoff"],
      countries: ["GB"],
      original_authors: ["Erico Verissimo"],
      original_title: "Olhai os lírios do campo",
      publishers: ["Greenwood"],
      title: "Consider the Lilies of the Field",
      year: 1969
    },
    %FlatPublication{
      authors: ["L. C. Kaplan"],
      countries: ["US"],
      original_authors: ["Graciliano Ramos"],
      original_title: "Angústia",
      publishers: ["Alfred A. Knopf"],
      title: "Anguish",
      year: 1946
    },
    %FlatPublication{
      authors: ["Linton Lemos Barrett"],
      countries: ["GB"],
      original_authors: ["Erico Verissimo"],
      original_title: "O tempo e o vento",
      publishers: ["Arco Publications"],
      title: "Time and the Wind",
      year: 1954
    },
    %FlatPublication{
      authors: ["Linton Lemos Barrett"],
      countries: ["GB"],
      original_authors: ["Erico Verissimo"],
      original_title: "Noite",
      publishers: ["Arco Publications"],
      title: "Night",
      year: 1956
    },
    %FlatPublication{
      authors: ["Linton Lemos Barrett"],
      countries: ["US"],
      original_authors: ["Erico Verissimo"],
      original_title: "O tempo e o vento",
      publishers: ["Macmillan"],
      title: "Time and the Wind",
      year: 1951
    },
    %FlatPublication{
      authors: ["Linton Lemos Barrett"],
      countries: ["US"],
      original_authors: ["Erico Verissimo"],
      original_title: "Noite",
      publishers: ["Macmillan"],
      title: "Night",
      year: 1956
    },
    %FlatPublication{
      authors: ["Linton Lemos Barrett", "Marie Barrett"],
      countries: ["US"],
      original_authors: ["Erico Verissimo"],
      original_title: "O senhor embaixador",
      publishers: ["Macmillan"],
      title: "His Excellency, the Ambassador",
      year: 1967
    },
    %FlatPublication{
      authors: ["Johnny Lorenz"],
      countries: ["CA"],
      original_authors: ["Clarice Lispector"],
      original_title: "Um sopro de vida: pulsações",
      publishers: ["New Directions"],
      title: "A Breath of Life (Pulsations)",
      year: 2012
    },
    %FlatPublication{
      authors: ["Margaret Richardson Hollingsworth"],
      countries: ["US"],
      original_authors: ["Mário de Andrade"],
      original_title: "Amar verbo intransitivo",
      publishers: ["MacCaulay"],
      title: "Fraulein",
      year: 1933
    },
    %FlatPublication{
      authors: ["Thomas Colchie"],
      countries: ["US"],
      original_authors: ["Graciliano Ramos"],
      original_title: "Memórias do cárcere",
      publishers: ["Evans"],
      title: "Jail Prison Memoirs",
      year: 1974
    },
    %FlatPublication{
      authors: ["William L. Grossman"],
      countries: ["GB"],
      original_authors: ["Machado de Assis"],
      original_title: "Memórias póstumas de Brás Cubas",
      publishers: ["W.H. Allen"],
      title: "Epitaph of a Small Winner",
      year: 1953
    },
    %FlatPublication{
      authors: ["William L. Grossman"],
      countries: ["US"],
      original_authors: ["Machado de Assis"],
      original_title: "Memórias póstumas de Brás Cubas",
      publishers: ["Noonday Press"],
      title: "Epitaph of a Small Winner",
      year: 1952
    }
  ]

  setup(_context) do
    # The seed is given as maps, because `Publication.Codec.nest/1` turns a
    # `FlatPublication` struct into a `Publication` struct, whose sources a
    # second cast cannot read.
    @publications
    |> Enum.map(&(&1 |> Map.from_struct() |> Map.delete(:__meta__)))
    |> seed_index()

    []
  end

  defp assert_publication_fields(publication, expected_fields) do
    Enum.each(
      Map.keys(publication),
      fn key ->
        assert key in expected_fields,
               """
               Expected publication

               #{inspect(publication, pretty: true)}

               to only contain fields #{inspect(expected_fields)}

               field #{key} found.
               """
      end
    )
  end

  defp assert_search_results(publications, expect: expected_values) do
    assert_search_results(publications, expect: expected_values, fields: [])
  end

  defp assert_search_results(publications, expect: expected_values, fields: expected_fields)
       when is_list(publications) and is_list(expected_values) do
    unless Keyword.keyword?(expected_values) do
      throw(
        "Expected values must be defined as a keyword with attribute as key and expected values as value"
      )
    end

    refute Enum.empty?(publications), "Expected publications not to be empty."

    unless Enum.empty?(expected_fields) do
      Enum.each(publications, &assert_publication_fields(&1, expected_fields))
    end

    Enum.each(publications, fn p ->
      assert Enum.any?(expected_values, fn {key, value} ->
               String.contains?(inspect(Map.fetch(p, key)), value)
             end),
             """
             Expected publication

             #{inspect(p, pretty: true)}

             to meet one of the following conditions:

             #{Enum.map_join(expected_values, "", fn
               {key, [v]} -> """
                 #{key} contains #{inspect(v, pretty: true)}
                 """
               {key, v} when is_list(v) -> """
                 #{key} contains one of #{inspect(v, pretty: true)}
                 """
               {key, v} -> """
                 #{key} contains #{inspect(v, pretty: true)}
                 """
             end)}
             """
    end)
  end

  defp select_attrs(publication, attributes) when is_map(publication) do
    Enum.filter(publication, fn {k, _} -> k in attributes end) |> Map.new()
  end

  defp select_attrs(publications, attributes) when is_list(publications) do
    Enum.map(publications, &select_attrs(&1, attributes))
  end

  describe "all/0" do
    test "returns all publications flattened" do
      {:ok, output} = Publication.Index.all()

      # Sources are covered by the codec/controller round-trip tests; this test is
      # about the flattened representation, so normalise them. (Some seeds carry
      # sources; they're zeroed here since this test only checks the flattened
      # shape.)
      strip = &%{&1 | __meta__: nil, id: nil, sources_pt: [], sources_en: []}

      actual = output |> Enum.map(strip) |> Enum.sort()
      expected = @publications |> Enum.map(strip) |> Enum.sort()

      assert expected == actual
    end
  end

  describe "all/1" do
    test "retrieves a subset of all publications attributes" do
      attributes = [:title, :original_title, :authors]

      {:ok, actual} = Publication.Index.all(select: attributes)

      expected =
        Publication.all()
        |> Publication.Codec.flatten()
        |> Util.stringify_keys()
        |> select_attrs(Enum.map(attributes, &Atom.to_string/1))

      assert Enum.sort(Util.stringify_keys(actual)) == Enum.sort(expected)
    end
  end

  describe "missing/1" do
    test "returns only the publications missing sources, ordered by id" do
      results = Publication.Index.missing(:sources)

      # The source-less seeds come back; the ones seeded with sources don't.
      expected_titles =
        @publications
        |> Enum.filter(&(&1.sources_pt in [nil, []]))
        |> Enum.map(& &1.title)
        |> Enum.sort()

      assert Enum.sort(Enum.map(results, & &1.title)) == expected_titles
      assert Enum.all?(results, &(&1.sources_pt == [] and &1.sources_en == []))

      # Stable ascending-id order — the wizard steps through a fixed queue.
      ids = Enum.map(results, & &1.id)
      assert ids == Enum.sort(ids)
    end
  end

  describe "search/1 with a single-word term present in the dataset" do
    test "retrieves publications by original author" do
      term = "Verissimo"
      expected_original_authors = ["Erico Verissimo", "Luis Fernando Verissimo"]

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          original_authors: expected_original_authors
        ]
      )
    end

    test "retrieves publications by title" do
      term = "Night"
      expected_titles = ["Night"]

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          title: expected_titles
        ]
      )
    end

    test "retrieves publications by original title" do
      term = "Noite"
      expected_original_titles = ["Noite"]

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          original_title: expected_original_titles
        ]
      )
    end

    test "retrieves publications by author" do
      term = "Brakel"
      expected_authors = ["Arthur Brakel"]

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          authors: expected_authors
        ]
      )
    end

    test "retrieves publications by publisher" do
      term = "Macmillan"
      expected_publishers = ["Macmillan"]

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          publishers: expected_publishers
        ]
      )
    end

    test "retrieves publications by year" do
      term = "1956"
      expected_years = ["1956"]

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          year: expected_years
        ]
      )
    end

    test "retrieves no publications for an inexistent term" do
      term = "Blablabla"

      assert {:ok, []} == Publication.Index.search(term)
    end
  end

  describe "search/1 with a single-word term not present in the dataset" do
    test "prioritizes words that start with the term" do
      term = "veri"

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          original_authors: ["Erico Verissimo", "Luis Fernando Verissimo"]
        ]
      )
    end

    test "does a fuzzy search when there's no words start with the term" do
      term = "vera"

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          original_title: ["Amar verbo intransitivo"]
        ]
      )
    end
  end

  describe "search/1 with a single-word term that matches several fields" do
    test "does a prefix search" do
      term = "Mari"

      # "Mário" is held with its accent folded away, so a term written without
      # one reaches it.
      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          title: "The Three Marias",
          authors: ["Marie Barrett"],
          original_title: "As três Marias",
          original_authors: ["Mário de Andrade"]
        ]
      )
    end

    test "does a fuzzy search" do
      term = "Maries"

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          title: "The Three Marias",
          authors: ["Marie Barrett"],
          original_title: "As três Marias",
          original_authors: ["Mário de Andrade"]
        ]
      )
    end
  end

  describe "all_order/0, search_order/1 and details/2" do
    test "the ordering lists the whole database, each publication once" do
      order = Publication.Index.all_order()

      assert length(order) == length(@publications)
      assert Enum.uniq(order) == order
    end

    test "a page draws no more than a page from the ordering" do
      order = Publication.Index.all_order()
      first = Publication.Index.details(Enum.take(order, Publication.Index.per_page()))

      assert length(first) == Publication.Index.per_page()
      assert length(first) < length(order)
    end

    test "paging the ordering by id yields the whole database, once, in that order" do
      order = Publication.Index.all_order()

      ids =
        order
        |> Enum.chunk_every(Publication.Index.per_page())
        |> Enum.flat_map(fn chunk ->
          chunk |> Publication.Index.details() |> Enum.map(& &1.id)
        end)

      assert ids == order
    end

    test "an id no longer in the database is left out, not shifted or repeated" do
      order = Publication.Index.all_order()

      # A missing id in the middle simply vanishes; the ones around it keep their
      # places, which is how a deletion since the order froze reads as a gap.
      with_hole = List.insert_at(order, div(length(order), 2), -1)

      assert Enum.map(Publication.Index.details(with_hole), & &1.id) == order
    end

    test "a search settles an ordering" do
      order = Publication.Index.search_order("Verissimo")

      assert order != []

      page =
        order
        |> Enum.take(Publication.Index.per_page())
        |> Publication.Index.details("Verissimo")

      assert length(page) <= Publication.Index.per_page()
      assert Enum.map(page, & &1.id) == Enum.take(order, length(page))
    end

    test "a search nothing answers settles no ordering" do
      assert Publication.Index.search_order("zzzzqqqq") == :none
    end

    test "the fuzzy ladder still settles an ordering" do
      assert Publication.Index.search_order("Maries") != []
    end

    test "a page carries an excerpt of each field that answered a row" do
      order = Publication.Index.search_order("Berkeley")
      page = Publication.Index.details(order, "Berkeley")

      row = Enum.find(page, &(&1.title == "Posthumous Reminiscences of Brás Cubas"))

      # Only the sources carry the word, so only they are excerpted.
      assert row.excerpts.sources_pt =~ "[[Berkeley]]"
      assert row.excerpts.title == nil
    end

    test "a plain listing carries no excerpts" do
      [row | _] =
        Publication.Index.all_order()
        |> Enum.take(1)
        |> Publication.Index.details()

      assert row.excerpts == nil
    end
  end

  describe "details/2 excerpts" do
    # Each row's excerpts, with the fields the search did not match left out.
    defp marked(term) do
      term
      |> Publication.Index.search_order()
      |> Publication.Index.details(term)
      |> Enum.map(&Map.reject(&1.excerpts, fn {_field, excerpt} -> is_nil(excerpt) end))
    end

    test "a free word marks the field carrying it, in every row" do
      rows = marked("machado")

      refute Enum.empty?(rows)
      assert Enum.all?(rows, &(&1.original_authors =~ "[[Machado]]"))
    end

    test "an operator marks its own field and no other" do
      rows = marked("title:night")

      refute Enum.empty?(rows)
      assert Enum.all?(rows, &(Map.keys(&1) == [:title]))
      assert Enum.all?(rows, &(&1.title == "[[Night]]"))
    end

    test "the same word scoped to another field marks there instead" do
      assert Enum.all?(marked("autor:machado"), &(Map.keys(&1) == [:original_authors]))
    end

    test "a quoted operator value marks the phrase, not what its words begin" do
      rows = marked(~s(autor:"machado de assis"))

      refute Enum.empty?(rows)
      assert Enum.all?(rows, &(&1.original_authors == "[[Machado]] [[de]] [[Assis]]"))
    end

    test "a misspelled operator value marks what it found" do
      rows = marked("title:nigth")

      refute Enum.empty?(rows)
      assert Enum.all?(rows, &(&1.title == "[[Night]]"))
    end

    test "a negated operator marks nothing, having excluded rather than answered" do
      rows = marked("machado -country:US")

      refute Enum.empty?(rows)
      assert Enum.all?(rows, &(&1.original_authors =~ "[[Machado]]"))
      refute Enum.any?(rows, &Map.has_key?(&1, :countries))
    end

    test "a spelled-out term marks what Postgres read it as" do
      rows = marked(~s("Berkeley"))

      assert Enum.any?(rows, &(&1[:sources_pt] =~ "[[Berkeley]]"))
    end
  end

  describe "details/2 matched countries" do
    # The countries each returned row answered with, by title.
    defp answering_countries(term) do
      term
      |> Publication.Index.search_order()
      |> Publication.Index.details(term)
      |> Map.new(fn row -> {row.title, Enum.reject(row.marked.countries, &is_nil/1)} end)
    end

    test "a country's name reports that country" do
      assert %{"Posthumous Reminiscences of Brás Cubas" => ["BR"]} =
               answering_countries("Brazil")
    end

    test "a row reports the country that answered and not the ones beside it" do
      # Dora Doralina is published in both GB and US, and only one was named.
      assert %{"Dora Doralina" => ["GB"]} = answering_countries("United Kingdom")
    end

    # "Estados Unidos" shares a word with "Reino Unido", and a country is
    # reported whole, so sharing one is not answering.
    test "a country sharing a word with the one named does not answer" do
      assert %{"Dora Doralina" => ["GB"]} = answering_countries("Reino Unido")
    end

    test "a country named alongside something else is still reported" do
      assert %{"Posthumous Reminiscences of Brás Cubas" => ["BR"]} =
               answering_countries("machado brazil")
    end

    test "a country an operator names is reported by the name it was written with" do
      assert %{"Dora Doralina" => ["GB"]} = answering_countries("pais:(Reino Unido)")
    end

    # A term that names no country outright is read a word at a time, so a
    # half-written name still says which countries answered it.
    test "a name only begun reports every country it could still be" do
      assert %{"Dora Doralina" => ["GB", "US"]} = answering_countries("United")
    end

    test "a country answers to a name readers use for it but no language does" do
      assert %{"Dora Doralina" => ["US"]} = answering_countries("USA")
    end

    test "a country answers to either of its ISO codes" do
      assert %{"Dora Doralina" => ["GB"]} = answering_countries("GBR")
    end

    test "a term that answered another field reports no country" do
      rows = answering_countries("machado")

      refute Enum.empty?(rows)
      assert Enum.all?(Map.values(rows), &(&1 == []))
    end

    test "a negated country reports none, having excluded rather than answered" do
      rows = answering_countries("machado -country:US")

      refute Enum.empty?(rows)
      assert Enum.all?(Map.values(rows), &(&1 == []))
    end

    test "a plain listing reports no countries at all" do
      [row | _] =
        Publication.Index.all_order()
        |> Enum.take(1)
        |> Publication.Index.details()

      assert row.marked == nil
    end
  end

  describe "search/1 by country" do
    test "a country's name finds the records that store its code" do
      assert {:ok, publications} = Publication.Index.search("Brazil")

      assert Enum.any?(publications, &("BR" in &1.countries))
    end

    test "a multi-word name finds the country" do
      assert {:ok, publications} = Publication.Index.search("United Kingdom")

      refute Enum.empty?(publications)
      assert Enum.any?(publications, &("GB" in &1.countries))
    end

    test "an alternate or translated name finds the country too" do
      assert {:ok, uk} = Publication.Index.search("Reino Unido")
      assert Enum.any?(uk, &("GB" in &1.countries))

      assert {:ok, us} = Publication.Index.search("USA")
      assert Enum.any?(us, &("US" in &1.countries))
    end

    test "a quoted name finds the country" do
      assert {:ok, publications} = Publication.Index.search(~s("United Kingdom"))

      assert Enum.any?(publications, &("GB" in &1.countries))
    end

    # A country code doubles as a common word (pt "um" is UM, "no" is NO).
    # Indexing names rather than codes keeps such a word in a record's title
    # from dragging in an unrelated country.
    test "a country whose code spells a common word is not pulled by that word" do
      bait =
        publication_fixture(%{
          title: "A Certain Captain",
          original_title: "Um Homem no Mundo",
          original_authors: ["Autor Teste"],
          authors: ["Test Translator"],
          year: 1970,
          countries: ["BR"],
          publishers: ["Editora Teste"]
        })

      for term <- ["Norway", "United"] do
        assert {:ok, results} = Publication.Index.search(term)
        refute Enum.any?(results, &(&1.id == bait.id))
      end
    end
  end

  describe "Keywords.standings/1" do
    alias RichardBurton.Publication.Index.Keywords

    defp standing(word), do: Map.fetch!(Keywords.standings([word]), word)

    test "a word the index holds stands for itself" do
      assert standing("night") == {:prefix, ["night"]}
    end

    test "an incomplete word stands for what it begins" do
      assert standing("mach") == {:prefix, ["machado"]}
    end

    test "a word the index does not hold stands for what it resembles" do
      assert standing("nigth") == {:fuzzy, ["night"]}
    end

    test "a word resembling nothing stands for nothing, and says it fell back" do
      # The tag still matters here: the caller has to tell "matched as typed"
      # from "found nothing either way".
      assert standing("zzzzqqqx") == {:fuzzy, []}
    end

    test "an accent is not a difference, the index holding the word without one" do
      # Otherwise every accented word would look like the index answered it with
      # something other than what was typed.
      assert standing("Angústia") == {:prefix, ["angustia"]}
      assert standing("angustia") == {:prefix, ["angustia"]}
    end

    test "answers several words at once, each as it would be answered alone" do
      words = ["night", "mach", "nigth", "zzzzqqqx", "Angústia", "Maries", "night"]

      assert Keywords.standings(words) == Map.new(words, &{&1, standing(&1)})
    end

    test "lists the words a word resembles most similar first" do
      {:fuzzy, words} = standing("Maries")

      similarities =
        Enum.map(words, fn word ->
          %{rows: [[similarity]]} =
            Repo.query!("SELECT similarity($1, unaccent('Maries'))", [word])

          similarity
        end)

      assert length(words) > 1
      assert similarities == Enum.sort(similarities, :desc)
    end

    test "looks nothing up for no words" do
      assert Keywords.standings([]) == %{}
    end
  end

  describe "Excerpt.resolution/1" do
    alias RichardBurton.Publication.Index.Excerpt

    test "a word the index took as written reports nothing" do
      assert Excerpt.resolution("machado") == []
    end

    test "a word the index could only resemble reports what it found instead" do
      [%{field: nil, typed: "Maries", words: words}] = Excerpt.resolution("Maries")

      assert Enum.sort(words) == ["marias", "marie", "mario"]
    end

    test "an accent is not a widening, being how the index holds the word anyway" do
      assert Excerpt.resolution("Angústia") == []
      assert Excerpt.resolution("Angustia") == []
    end

    test "an operator value reports under the field it named" do
      assert Excerpt.resolution("title:nigth") == [
               %{field: "title", typed: "nigth", words: ["night"]}
             ]
    end

    test "only the widened part of a term is reported" do
      assert Excerpt.resolution("machado title:nigth") == [
               %{field: "title", typed: "nigth", words: ["night"]}
             ]
    end

    test "a field is reported by the name a reader types, not the column" do
      # `autor` scopes to `original_authors`, which is not a name a term accepts.
      assert Excerpt.resolution("autor:machadoo") == [
               %{field: "author", typed: "machadoo", words: ["machado"]}
             ]
    end

    test "a quoted value matched as the phrase it is, so it was never widened" do
      assert Excerpt.resolution(~s(author:"machado de assis")) == []
    end

    test "a negated operator reports nothing, having excluded rather than answered" do
      assert Excerpt.resolution("machado -country:US") == []
    end

    test "a year reports nothing, holding no words" do
      assert Excerpt.resolution("year:1950-1960") == []
    end

    # The operator resolves its value to the countries it names; it never asks
    # the indexed words. Reporting them described a search that did not happen —
    # "us" was said to have matched "usa", "us" and "useful".
    test "a country reports nothing, being resolved rather than widened" do
      assert Excerpt.resolution("country:us") == []
      assert Excerpt.resolution("country:US") == []
      assert Excerpt.resolution("pais:Holanda") == []
    end

    test "a country alongside a widened word leaves that word reported" do
      assert [%{field: nil, typed: "Maries"}] = Excerpt.resolution("Maries country:us")
    end

    test "a spelled-out term is read by Postgres, and reports nothing" do
      assert Excerpt.resolution(~s("Berkeley")) == []
    end

    test "a word the index does not hold reports nothing, there being no answer" do
      assert Excerpt.resolution("zzzzqqqx") == []
    end
  end

  describe "search/1 spelled out" do
    test "a quoted phrase is asked for as written" do
      assert {:ok, publications} = Publication.Index.search(~s("Civil Servant"))

      assert Enum.all?(publications, &(&1.title == "Diary of a Civil Servant"))
    end

    test "a word can be excluded" do
      {:ok, all} = Publication.Index.search("Verissimo")
      {:ok, fewer} = Publication.Index.search("Verissimo -Noite")

      assert length(fewer) < length(all)
      refute Enum.any?(fewer, &(&1.original_title == "Noite"))
    end
  end

  describe "search/1 with :or" do
    defp ids(publications), do: MapSet.new(publications, & &1.id)

    test "matches either alternative" do
      {:ok, verissimo} = Publication.Index.search("Verissimo")
      {:ok, assis} = Publication.Index.search("Assis")
      {:ok, either} = Publication.Index.search("Verissimo :or Assis")

      refute MapSet.equal?(ids(verissimo), ids(assis))
      assert ids(either) == MapSet.union(ids(verissimo), ids(assis))
    end

    test "the operator is case-insensitive" do
      {:ok, lower} = Publication.Index.search("Verissimo :or Assis")
      {:ok, upper} = Publication.Index.search("Verissimo :OR Assis")

      assert Enum.map(lower, & &1.id) == Enum.map(upper, & &1.id)
    end

    test "words within an alternative still narrow it" do
      {:ok, verissimo} = Publication.Index.search("Verissimo")
      {:ok, erico} = Publication.Index.search("Erico Verissimo")
      {:ok, machado} = Publication.Index.search("Machado")
      {:ok, either} = Publication.Index.search("Erico Verissimo :or Machado")

      # "Erico Verissimo" is narrowed by both its words to a subset of what
      # "Verissimo" alone matches, and the whole term adds the second alternative.
      refute Enum.empty?(erico)
      assert MapSet.subset?(ids(erico), ids(verissimo))
      assert ids(either) == MapSet.union(ids(erico), ids(machado))
    end

    test "a fully misspelled term falls back to fuzzy per alternative" do
      {:ok, fuzzy} = Publication.Index.search("Verissimoo :or Machadoo")

      refute Enum.empty?(fuzzy)
      assert Enum.any?(fuzzy, &("Erico Verissimo" in &1.original_authors))
      assert Enum.any?(fuzzy, &("Machado de Assis" in &1.original_authors))
    end

    test "an alternative resembling nothing drops out, rather than widening the term" do
      # Neither alternative matches as typed, so both are retried fuzzily, and
      # only the first resolves to an indexed word. The second is left asking
      # for nothing, which excludes it instead of matching every publication.
      {:ok, fuzzy} = Publication.Index.search("Nigth :or zzzzqqqx")

      refute Enum.empty?(fuzzy)
      assert Enum.all?(fuzzy, &(&1.title == "Night"))
    end

    test "the operator answers to Portuguese too" do
      {:ok, english} = Publication.Index.search("Verissimo :or Assis")
      {:ok, portuguese} = Publication.Index.search("Verissimo :ou Assis")

      refute Enum.empty?(portuguese)
      assert ids(english) == ids(portuguese)
    end

    test "a bare `or` is a word to search for, not an operator" do
      # Which is the point of the colon: a title may well contain "or", and a
      # reader typing it means the word. So it narrows like any other word —
      # here to nothing, no record carrying all three — rather than widening.
      {:ok, widened} = Publication.Index.search("Verissimo :or Assis")
      {:ok, literal} = Publication.Index.search("Verissimo or Assis")

      assert literal == []
      refute Enum.empty?(widened)
    end
  end

  describe "search/1 with field operators" do
    defp found(term) do
      {:ok, publications} = Publication.Index.search(term)
      publications
    end

    # Whether any of a list column's values contains the given text.
    defp holds?(values, text), do: Enum.any?(values, &(String.downcase(&1) =~ text))

    test "a field operator matches that field only" do
      results = found("title:night")

      refute Enum.empty?(results)
      assert Enum.all?(results, &(String.downcase(&1.title) =~ "night"))
    end

    test "the same word scoped to another field returns different results" do
      by_title = found("title:noite")
      by_original = found("original:noite")

      assert Enum.empty?(by_title)
      refute Enum.empty?(by_original)
      assert Enum.all?(by_original, &(String.downcase(&1.original_title) =~ "noite"))
    end

    test "translator and author match different columns" do
      translators = found("translator:barrett")
      authors = found("autor:verissimo")

      refute Enum.empty?(translators)
      assert Enum.all?(translators, &holds?(&1.authors, "barrett"))

      refute Enum.empty?(authors)
      assert Enum.all?(authors, &holds?(&1.original_authors, "verissimo"))
    end

    test "publisher and country can be filtered" do
      assert Enum.all?(
               found("publisher:macmillan"),
               &holds?(&1.publishers, "macmillan")
             )

      assert Enum.all?(found("country:GB"), &("GB" in &1.countries))
      refute Enum.empty?(found("editora:macmillan"))
      refute Enum.empty?(found("pais:GB"))
    end

    test "year matches a single year or a range" do
      assert Enum.all?(found("year:1956"), &(&1.year == 1956))
      assert Enum.all?(found("year:1950-1960"), &(&1.year >= 1950 and &1.year <= 1960))
      assert Enum.all?(found("ano:2000-"), &(&1.year >= 2000))
      assert Enum.all?(found("year:-1950"), &(&1.year <= 1950))

      refute Enum.empty?(found("year:1950-1960"))
    end

    test "source matches the provenance rather than the record's own fields" do
      assert_search_results(found("source:berkeley"),
        expect: [title: "Posthumous Reminiscences of Brás Cubas"]
      )

      # "Night" is a title, and no publication's sources mention it, so scoping
      # the word to the sources finds nothing.
      assert found("source:night") == []
      refute Enum.empty?(found("fonte:austin"))
    end

    test "a value the operator cannot use narrows to nothing" do
      # Dropping the operator instead would answer a narrowing with a wider
      # search than the one the reader started from.
      assert [] == found("year:recently")
      assert [] == found("title:zzzzzzz")

      refute Enum.empty?(found("machado"))
      assert [] == found("machado year:recently")
    end

    test "a leading minus negates the filter" do
      all = found("translator:barrett")
      without = found("translator:barrett -country:US")

      refute Enum.empty?(without)
      assert length(without) < length(all)
      refute Enum.any?(without, &("US" in &1.countries))
    end

    test "a quoted value matches as a phrase, in order" do
      assert Enum.all?(found(~s(title:"time and the wind")), &(&1.title == "Time and the Wind"))
      # The same words in another order are not that phrase.
      assert found(~s(title:"wind and the time")) == []
    end

    test "a bracketed value matches several words of one field, in any order" do
      grouped = found("title:(time wind)")

      refute Enum.empty?(grouped)
      assert Enum.all?(grouped, &(&1.title == "Time and the Wind"))
      # Order does not matter, unlike a quoted phrase.
      assert Enum.map(found("title:(wind time)"), & &1.id) == Enum.map(grouped, & &1.id)
      assert found(~s(title:"wind time")) == []
    end

    test "author matches the original author, translator the translator" do
      writers = found("author:verissimo")
      renderers = found("translator:barrett")

      refute Enum.empty?(writers)
      assert Enum.all?(writers, &holds?(&1.original_authors, "verissimo"))

      refute Enum.empty?(renderers)
      assert Enum.all?(renderers, &holds?(&1.authors, "barrett"))
    end

    test "an operator narrows the free words in the same alternative" do
      loose = found("night")
      narrowed = found("night country:US")

      refute Enum.empty?(narrowed)
      assert length(narrowed) < length(loose)
      assert Enum.all?(narrowed, &("US" in &1.countries))
    end

    test "a country operator answers to a name, not only to the stored code" do
      by_code = found("country:GB")

      refute Enum.empty?(by_code)
      assert Enum.all?(by_code, &("GB" in &1.countries))

      for named <- ["country:GBR", ~s(country:"United Kingdom"), "pais:(Reino Unido)"] do
        assert Enum.map(found(named), & &1.id) == Enum.map(by_code, & &1.id),
               "#{named} did not reach the country it names"
      end
    end

    test "a country operator answers to a name readers use that no page writes" do
      assert Enum.all?(found("country:USA"), &("US" in &1.countries))
      refute Enum.empty?(found("country:USA"))
    end

    # "Brazil" begins no other country's name, but "BR" begins "Britain", which
    # GB goes by. Writing a country out in full names that one alone.
    test "a country written in full names it alone, not the names it begins" do
      assert Enum.all?(found("country:BR"), &("BR" in &1.countries))
    end

    test "a country no name answers to narrows the term to nothing" do
      assert found("country:zzzzqqqq") == []
    end

    test "an operator applies to its own alternative only" do
      either = found("country:BR :or country:CA")

      refute Enum.empty?(either)
      assert Enum.all?(either, &("BR" in &1.countries or "CA" in &1.countries))
      assert Enum.any?(either, &("BR" in &1.countries))
      assert Enum.any?(either, &("CA" in &1.countries))
    end

    test "a term of only operators matches without free words" do
      results = found("year:1956")

      refute Enum.empty?(results)
      assert Enum.all?(results, &(&1.year == 1956))
    end

    test "a misspelled operator value falls back to fuzzy matching" do
      assert Enum.all?(found("title:nigth"), &(&1.title == "Night"))
      refute Enum.empty?(found("title:nigth"))

      # Inside a bracketed value too, word by word.
      refute Enum.empty?(found("title:(nigth)"))

      # And what resembles nothing still answers nothing.
      assert found("title:zzzzqqqx") == []
    end

    test "an incomplete operator value matches by prefix" do
      assert Enum.all?(found("translator:barr"), &holds?(&1.authors, "barr"))
      refute Enum.empty?(found("translator:barr"))
    end

    test "an unrecognised prefix is searched as free text" do
      # A colon someone typed is not a failed query: the term is looked for as
      # text, and answers as any text does — including the fuzzy ladder, which
      # is why a word buried in it can still find something.
      assert found("nosuchfield:zzzzqqqqx") == []
      refute Enum.empty?(found("nosuchfield:barrett"))
    end
  end

  describe "search/1 with accents" do
    test "a term written without them finds the words that carry them" do
      {:ok, folded} = Publication.Index.search("Angustia")
      {:ok, written} = Publication.Index.search("Angústia")

      assert_search_results(folded, expect: [original_title: "Angústia"])
      assert Enum.map(folded, & &1.id) == Enum.map(written, & &1.id)
    end

    test "a term written with them finds what is held without" do
      assert {:ok, publications} = Publication.Index.search("Frãulein")

      assert_search_results(publications, expect: [title: "Fraulein"])
    end
  end

  describe "search/1 over a publication's sources" do
    test "finds a publication by a word only its sources carry" do
      assert {:ok, publications} = Publication.Index.search("Berkeley")

      assert_search_results(publications,
        expect: [title: "Posthumous Reminiscences of Brás Cubas"]
      )
    end

    test "a title outranks a passing mention in someone else's sources" do
      assert {:ok, [first | _]} = Publication.Index.search("Three Marias")

      assert first.title == "The Three Marias"
    end
  end

  describe "search/1 with a composite term present in the dataset" do
    test "retrieves publications answering every word" do
      term = "Marie Barrett"

      assert {:ok, publications} = Publication.Index.search(term)

      assert_search_results(
        publications,
        expect: [
          authors: ["Linton Lemos Barrett", "Marie Barrett"]
        ]
      )
    end
  end

  describe "search/1 with a whole title as the term" do
    # A title is what the publication's own link searches for.
    test "returns the publication the title belongs to, and not the rest" do
      assert {:ok, publications} = Publication.Index.search("Diary of a Civil Servant")

      assert Enum.all?(publications, &(&1.title == "Diary of a Civil Servant"))
    end

    test "each word narrows what the one before it found" do
      {:ok, one_word} = Publication.Index.search("Diary")
      {:ok, three_words} = Publication.Index.search("Diary Civil Servant")

      assert length(three_words) <= length(one_word)
      assert Enum.any?(three_words, &(&1.title == "Diary of a Civil Servant"))
    end

    test "a word naming nothing does not empty the search" do
      assert {:ok, publications} = Publication.Index.search("Diary zzzzqqq Servant")

      assert Enum.any?(publications, &(&1.title == "Diary of a Civil Servant"))
    end
  end

  describe "search/2 with a single-word term present in the dataset" do
    test "retrieves a subset of all publications attributes, by original author" do
      term = "Verissimo"
      attributes = [:title, :original_title, :original_authors, :authors]
      expected_original_authors = ["Erico Verissimo", "Luis Fernando Verissimo"]

      assert {:ok, publications} = Publication.Index.search(term, select: attributes)

      assert_search_results(
        publications,
        expect: [
          original_authors: expected_original_authors
        ],
        fields: attributes
      )
    end
  end

  describe "notes" do
    @notes [
      paragraph([
        run("Reviewed in "),
        run("The New Yorker", %{"italic" => true}),
        run(", with a zanzibarian flourish.")
      ])
    ]

    @notas paragraphs(["Resenhada na The New Yorker, com um floreio quixotesco."])

    setup do
      [publication] =
        seed_index([
          %{
            title: "Dona Flor and Her Two Husbands",
            year: 1969,
            countries: ["US"],
            publishers: ["Knopf"],
            authors: ["Harriet de Onís"],
            original_title: "Dona Flor e seus dois maridos",
            original_authors: ["Jorge Amado"],
            notes_pt: @notas,
            notes_en: @notes
          }
        ])

      [publication: publication]
    end

    # Returns the keys of the JSON object `row` is encoded as.
    defp json_keys(row), do: row |> Jason.encode!() |> Jason.decode!() |> Map.keys()

    test "a listed row does not hold them, and its JSON has no notes keys",
         %{publication: publication} do
      assert [row] = Publication.Index.details([publication.id])

      assert %FlatPublication{
               title: "Dona Flor and Her Two Husbands",
               notes_pt: nil,
               notes_en: nil
             } = row

      assert "title" in json_keys(row)
      refute "notes_pt" in json_keys(row)
      refute "notes_en" in json_keys(row)

      assert [row] = Publication.Index.details([publication.id], "Flor")
      assert row.excerpts.title =~ "[[Flor]]"
      refute "notes_pt" in json_keys(row)

      unsourced = Publication.Index.missing(:sources)
      assert [row] = Enum.filter(unsourced, &(&1.id == publication.id))
      refute "notes_en" in json_keys(row)
    end

    test "missing/1 returns whole publications with notes in the other language only",
         %{publication: publication} do
      attrs = %{
        year: 1984,
        countries: ["GB"],
        publishers: ["Faber"],
        authors: ["João Ubaldo Ribeiro"],
        original_title: "Sargento Getúlio",
        original_authors: ["João Ubaldo Ribeiro"]
      }

      [portuguese_only, without_notes] =
        seed_index([
          Map.merge(attrs, %{title: "Sergeant Getúlio", notes_pt: @notas}),
          Map.merge(attrs, %{title: "Sergeant Getulio, again"})
        ])

      seeded = [publication.id, portuguese_only.id, without_notes.id]
      missing = fn gap -> Enum.filter(Publication.Index.missing(gap), &(&1.id in seeded)) end

      assert [row] = missing.(:notes_en)
      assert %FlatPublication{notes_pt: @notas, notes_en: nil} = row
      assert row.id == portuguese_only.id
      assert "notes_en" in json_keys(row)

      assert [] == missing.(:notes_pt)
    end

    test "all/0 and search/1 return them in both languages", %{publication: publication} do
      {:ok, all} = Publication.Index.all()

      assert %FlatPublication{notes_pt: @notas, notes_en: @notes} =
               Enum.find(all, &(&1.id == publication.id))

      {:ok, found} = Publication.Index.search("Flor")

      assert %FlatPublication{notes_pt: @notas, notes_en: @notes} =
               Enum.find(found, &(&1.id == publication.id))
    end

    test "all/1 and search/2 return them when asked for them, alone or with other fields" do
      {:ok, rows} = Publication.Index.all(select: [:title, :notes_en])
      assert Enum.all?(rows, &(Map.keys(&1) |> Enum.sort() == [:notes_en, :title]))

      assert %{notes_en: @notes} =
               Enum.find(rows, &(&1.title == "Dona Flor and Her Two Husbands"))

      assert rows |> Enum.map(& &1.notes_en) |> Enum.count(&(&1 != nil)) == 1

      assert {:ok, [%{notes_pt: @notas, notes_en: @notes} = row]} =
               Publication.Index.search("Flor", select: [:notes_pt, :notes_en])

      assert Map.keys(row) |> Enum.sort() == [:notes_en, :notes_pt]

      {:ok, rows} = Publication.Index.all(select: [:title])
      refute Enum.any?(rows, &(Map.has_key?(&1, :notes_pt) or Map.has_key?(&1, :notes_en)))
    end

    test "the search reads them in neither language" do
      assert Publication.Index.search_order("zanzibarian") == :none
      assert Publication.Index.search_order("quixotesco") == :none
    end
  end

  describe "sources in two languages" do
    setup do
      [publication] =
        seed_index([
          %{
            title: "Sergeant Getúlio",
            year: 1978,
            countries: ["US"],
            publishers: ["Houghton Mifflin"],
            authors: ["João Ubaldo Ribeiro"],
            original_title: "Sargento Getúlio",
            original_authors: ["João Ubaldo Ribeiro"],
            sources_pt: ["Catálogo da Biblioteca Nacional, 1979.", "Resenha xilográfica, 1980."],
            sources_en: ["A woodcut review, 1980.", "Translator's foreword, 1978."]
          }
        ])

      [publication: publication]
    end

    test "a listed row holds the sources of each language in order", %{publication: publication} do
      assert [row] = Publication.Index.details([publication.id])

      assert row.sources_pt == [
               "Catálogo da Biblioteca Nacional, 1979.",
               "Resenha xilográfica, 1980."
             ]

      assert row.sources_en == ["A woodcut review, 1980.", "Translator's foreword, 1978."]

      assert %{"sources_pt" => [_, _], "sources_en" => [_, _]} =
               row |> Jason.encode!() |> Jason.decode!()
    end

    test "a word of either language finds the publication, alone or under source:",
         %{publication: publication} do
      for term <- ["foreword", "xilográfica", "source:woodcut", "fonte:biblioteca"] do
        assert {:ok, found} = Publication.Index.search(term)
        assert Enum.any?(found, &(&1.id == publication.id)), "#{term} found nothing"
      end
    end

    test "the marks and excerpts of a search are given for each language's sources",
         %{publication: publication} do
      assert [row] = Publication.Index.details([publication.id], "foreword")

      assert row.marked.sources_pt == [nil, nil]
      assert row.marked.sources_en == [nil, "Translator's [[foreword]], 1978."]
      assert row.excerpts.sources_pt == nil
      assert row.excerpts.sources_en =~ "[[foreword]]"

      assert [row] = Publication.Index.details([publication.id], "1980")

      assert row.marked.sources_pt == [nil, "Resenha xilográfica, [[1980]]."]
      assert row.marked.sources_en == ["A woodcut review, [[1980]].", nil]
    end

    test "a publication with sources in either language is not unsourced",
         %{publication: publication} do
      unsourced = Publication.Index.missing(:sources)
      refute Enum.any?(unsourced, &(&1.id == publication.id))

      [english_only] =
        seed_index([
          %{
            title: "Sergeant Getúlio",
            year: 1984,
            countries: ["GB"],
            publishers: ["Faber"],
            authors: ["João Ubaldo Ribeiro"],
            original_title: "Sargento Getúlio",
            original_authors: ["João Ubaldo Ribeiro"],
            sources_en: ["Faber catalogue, 1984."]
          }
        ])

      unsourced = Publication.Index.missing(:sources)
      refute Enum.any?(unsourced, &(&1.id == english_only.id))

      # It is missing sources in Portuguese, and none in English.
      assert Enum.any?(Publication.Index.missing(:sources_pt), &(&1.id == english_only.id))
      refute Enum.any?(Publication.Index.missing(:sources_en), &(&1.id == english_only.id))
    end
  end
end
