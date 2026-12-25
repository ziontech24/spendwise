"""link expenses to planned expenses

Revision ID: 8660cfae8a11
Revises: f2c310fb806a
Create Date: 2026-12-25 07:51:34.933549

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8660cfae8a11'
down_revision: Union[str, Sequence[str], None] = 'f2c310fb806a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("expenses", schema=None) as batch_op:
        batch_op.add_column(
            sa.Column("planned_expense_id", sa.Integer(), nullable=True)
        )

        batch_op.create_unique_constraint(
            "uq_expenses_planned_expense_id",
            ["planned_expense_id"],
        )

        batch_op.create_foreign_key(
            "fk_expenses_planned_expense_id",
            "planned_expenses",
            ["planned_expense_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    with op.batch_alter_table("expenses", schema=None) as batch_op:
        batch_op.drop_constraint(
            "fk_expenses_planned_expense_id",
            type_="foreignkey",
        )

        batch_op.drop_constraint(
            "uq_expenses_planned_expense_id",
            type_="unique",
        )

        batch_op.drop_column("planned_expense_id")