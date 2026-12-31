"""Item report CRUD, filtering, and deterministic potential matching."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.entities import Claim, Item, User
from app.schemas.schemas import ItemIn, ItemOut, MatchOut
from app.services.matching import MATCH_THRESHOLD, compute_match_score

router = APIRouter(prefix="/api/items", tags=["Items"])


def get_item_or_404(session: Session, item_id: int) -> Item:
    item = session.get(Item, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.post("", response_model=ItemOut, status_code=201)
def create_item(
    body: ItemIn,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_db),
) -> Item:
    item = Item(owner_id=user.id, **body.model_dump())
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


@router.get("", response_model=list[ItemOut])
def list_items(
    q: str = Query("", max_length=100),
    category: str = Query("", max_length=100),
    location: str = Query("", max_length=100),
    kind: Literal["lost", "found", ""] = "",
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    session: Session = Depends(get_db),
) -> list[Item]:
    stmt = select(Item)
    search_term = q.strip()
    if search_term:
        escaped = search_term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        stmt = stmt.where(Item.name.ilike(f"%{escaped}%", escape="\\"))
    if category.strip():
        stmt = stmt.where(Item.category == category.strip())
    if location.strip():
        stmt = stmt.where(func.lower(Item.location) == location.strip().lower())
    if kind:
        stmt = stmt.where(Item.kind == kind)

    return list(
        session.scalars(
            stmt.order_by(Item.created_at.desc(), Item.id.desc())
            .offset(offset)
            .limit(limit)
        ).all()
    )


@router.get("/{item_id}", response_model=ItemOut)
def get_item(item_id: int, session: Session = Depends(get_db)) -> Item:
    return get_item_or_404(session, item_id)


@router.put("/{item_id}", response_model=ItemOut)
def update_item(
    item_id: int,
    body: ItemIn,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_db),
) -> Item:
    item = get_item_or_404(session, item_id)
    if user.role != "admin" and (item.owner_id != user.id or item.status != "active"):
        raise HTTPException(
            status_code=403, detail="Only active report owners can edit"
        )

    if body.kind != item.kind:
        has_claims = session.scalar(
            select(Claim.id).where(Claim.item_id == item.id).limit(1)
        )
        if has_claims is not None:
            raise HTTPException(
                status_code=409,
                detail="Cannot change report kind after claims have been submitted",
            )

    for field, value in body.model_dump().items():
        setattr(item, field, value)
    session.commit()
    session.refresh(item)
    return item


@router.delete("/{item_id}", status_code=204)
def delete_item(
    item_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_db),
) -> None:
    item = get_item_or_404(session, item_id)
    if user.role != "admin" and (item.owner_id != user.id or item.status != "active"):
        raise HTTPException(
            status_code=403, detail="Only active report owners can delete"
        )
    session.delete(item)
    session.commit()


@router.get("/{item_id}/matches", response_model=list[MatchOut])
def get_matches(item_id: int, session: Session = Depends(get_db)) -> list[MatchOut]:
    item = get_item_or_404(session, item_id)
    if item.kind != "lost":
        return []

    found_items = session.scalars(
        select(Item).where(Item.kind == "found", Item.status == "active")
    ).all()

    matches: list[MatchOut] = []
    for candidate in found_items:
        result = compute_match_score(item, candidate)
        if result["score"] >= MATCH_THRESHOLD:
            matches.append(MatchOut(item=ItemOut.model_validate(candidate), **result))

    return sorted(matches, key=lambda entry: entry.score, reverse=True)
