"""Add countries with their flags, and the country of every team and rider"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: str | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

COUNTRIES = {
    "BE": "Belgium",
    "CZ": "Czechia",
    "ES": "Spain",
    "GB": "Great Britain",
    "IT": "Italy",
    "SE": "Sweden",
}

# A database from before this migration already has the demo data, and nobody else can add teams
# or riders. They get the same countries here as in a new database.
TEAMS = {
    "BE": ["Northwind", "Meadowlark"],
    "CZ": ["Silverline"],
    "ES": ["Red Kite Racing"],
    "GB": ["Harbour Cycling", "Ironbridge"],
    "IT": ["Granite Peak"],
    "SE": ["Team Aurora"],
}
RIDERS = {
    "BE": [
        "Matteo Ferrand",
        "Ruben Castellane",
        "Felix Brandauer",
        "Adrien Morvan",
        "Bram Oosterling",
        "Stefan Albrechter",
        "Joris Daelmans",
        "Thibault Marchelle",
        "Finn Achterberg",
        "Lukas Steinbacher",
        "Vincent Delacourt",
        "Bastien Lavergne",
        "Dominik Kesselring",
        "Hugo Beauvallon",
        "Quentin Rousselet",
        "Yannick Perrodin",
        "Benoit Charlemont",
    ],
    "CZ": [
        "Tomas Varga",
        "Pavel Dvorsky",
        "Mateusz Zielonka",
        "Marek Sobotka",
        "Patrik Novotka",
        "Gregor Pintar",
        "Ivan Petrovar",
        "Jakub Wisnia",
        "Tibor Kovarik",
        "Zoran Miladin",
        "Cristian Dragosan",
    ],
    "ES": [
        "Iker Zubiarra",
        "Diego Salvatierra",
        "Andres Quintanar",
        "Gonzalo Peralta",
        "Julen Etxarri",
        "Miguel Tavora",
        "Xabier Olabarri",
        "Carlos Medrano",
        "Nicolas Arribal",
        "Pedro Almansa",
        "Rafael Montalvar",
    ],
    "GB": [
        "Callum Thorne",
        "Owen Fairweather",
        "Samuel Corrigan",
        "Toby Ashgrove",
        "Leo Winterbourne",
        "Simon Haldane",
        "William Hartnoll",
        "Aidan Kilbride",
    ],
    "IT": [
        "Luca Montefalco",
        "Dario Bellandi",
        "Fabio Montereale",
        "Marco Vitalone",
    ],
    "SE": [
        "Jonas Lindqvist",
        "Nils Overgaard",
        "Emil Strandvik",
        "Henrik Solvang",
        "Rasmus Lykke",
        "Oscar Wennerholm",
        "Anton Rydell",
        "Erik Tofteland",
        "Kristian Aabye",
        "Otto Lindhagen",
        "Ulrik Sandmoen",
        "Viktor Blomgren",
        "David Eskelund",
    ],
}


def upgrade() -> None:
    country = op.create_table(
        "country",
        sa.Column("code", sa.String(length=2), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("flag", sa.String(), nullable=False),
        sa.PrimaryKeyConstraint("code", name=op.f("pk_country")),
        sa.UniqueConstraint("name", name=op.f("uq_country_name")),
    )
    op.bulk_insert(
        country,
        [
            {"code": code, "name": name, "flag": f"/flags/{code.lower()}.svg"}
            for code, name in COUNTRIES.items()
        ],
    )
    add_country_of("team", TEAMS)
    add_country_of("rider", RIDERS)


def add_country_of(table_name: str, names: dict[str, list[str]]) -> None:
    op.add_column(table_name, sa.Column("country_code", sa.String(length=2), nullable=True))
    table = sa.table(table_name, sa.column("name"), sa.column("country_code"))
    for code, names_there in names.items():
        op.execute(table.update().where(table.c.name.in_(names_there)).values(country_code=code))
    op.alter_column(table_name, "country_code", nullable=False)
    op.create_foreign_key(
        op.f(f"fk_{table_name}_country_code"), table_name, "country", ["country_code"], ["code"]
    )


def downgrade() -> None:
    op.drop_column("rider", "country_code")
    op.drop_column("team", "country_code")
    op.drop_table("country")
